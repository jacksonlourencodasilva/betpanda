import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router";
import { LaunchBetbyResponse } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { PATH } from "../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../onboardingpage/modalview/utils";
import { showCashier } from "../../payments/DepositActions";
import { CashierSection } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import { usePrevious } from "../../user/ui/utils";
import KycBlockedModal from "../../core/kyc/KycBlockedModal";
import BetbyClientService, { BetbyParamters, handleConfig } from "./BetbyClient";

export enum BRrenderStatus {
  fail,
  success,
  pending,
}

interface BetbyAppProps {
  lng?: string;
  currency?: string;
  config?: BetbyParamters;
}

function BetbyApp(props: BetbyAppProps) {
  const history = useHistory();
  const location = useLocation();
  const dispatch = useDispatch();
  const betbyRef = useRef<BetbyClientService | undefined>(undefined);
  const [status, setStatus] = useState<BRrenderStatus>(BRrenderStatus.pending);
  const load = useRef<number>(0);
  const lastInternalPath = useRef<string | null>(null);
  const hasProcessedInitialNavigation = useRef(false);
  const prevToken = usePrevious(props.config?.config.token);
  const prevCurrency = usePrevious(props.currency);

  const operatorDefaultCurrency = getContainer().getSettingsService().getSettingsData()?.currencies?.[0]?.code ?? "";

  const onTokenExpiredCallback = async (): Promise<string | null> => {
    return (
      (
        await getContainer()
          .getSportsbookService()
          .getBetbyGameLaunchUrl(props.lng ? props.lng : "EN", props.currency ? props.currency : operatorDefaultCurrency)
      ).token ?? null
    );
  };

  // Route Betby's in-widget login/register through setModalPath (the same helper the site nav uses)
  // so the active bt-path deep link is preserved. Building the search fresh here would discard it.
  const onLoginCallback = () => {
    setModalPath({ path: { type: PATH.LOGIN, modal: PATH.MODAL_TYPE }, history });
  };

  const onRegisterCallback = () => {
    setModalPath({ path: { type: PATH.REGISTRATION, modal: PATH.MODAL_TYPE }, history });
  };

  const onRechargeCallback = () => {
    dispatch(showCashier(true, CashierSection.DEPOSIT));
  };

  const onPushSearchParamCallback = useCallback(
    (path: string) => {
      if (history.action === "POP") {
        return;
      }
      lastInternalPath.current = path;
      history.replace({ search: new URLSearchParams({ "bt-path": path }).toString() });
    },
    [history],
  );

  const onSessionRefreshCallback = async (): Promise<void> => {
    if (!betbyRef.current || !props.lng) return;
    try {
      const response = props.config?.config.token
        ? await getContainer()
            .getSportsbookService()
            .getBetbyGameLaunchUrl(props.lng, props.currency ?? operatorDefaultCurrency)
        : await getContainer().getSportsbookService().getBetbyAnonymousGameLaunchUrl();
      const freshConfig = handleConfig(response, props.lng);
      await betbyRef.current.updateClient(freshConfig);
      setStatus(BRrenderStatus.success);
    } catch {
      setStatus(BRrenderStatus.fail);
    }
  };

  const handlePathChange = () => {
    const btPath = new URLSearchParams(location.search).get("bt-path");
    return btPath ? decodeURIComponent(btPath) : null;
  };

  useEffect(() => {
    const btPath = handlePathChange();
    if (btPath !== null && btPath === lastInternalPath.current) {
      lastInternalPath.current = null;
      return;
    }
    // Skip updateOptions on back/forward navigation after the initial mount.
    // Betby handles popstate internally; calling updateOptions on POP would
    // cause it to re-push the same URL, trapping the user in a loop.
    if (hasProcessedInitialNavigation.current && history.action === "POP") {
      return;
    }
    hasProcessedInitialNavigation.current = true;
    if (props.config) {
      if (betbyRef.current != undefined) {
        if (btPath !== null) {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          betbyRef.current?.client?.updateOptions({ url: btPath });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // Handle currency changes by using prevCurrency to avoid running on initial render
  useEffect(() => {
    if (props.currency !== prevCurrency && prevCurrency && props.config) {
      // If currency changed we reinitialize BetbyClient
      setStatus(BRrenderStatus.pending);
    }
  }, [props.currency, prevCurrency, props.config]);

  useEffect(() => {
    if (props.config) {
      if (betbyRef.current != undefined) {
        if (load.current !== 0) {
          try {
            if (prevToken != props.config.config.token) {
              betbyRef.current
                ?.updateClient(props.config)
                .then(() => {
                  setStatus(BRrenderStatus.success);
                })
                .catch(() => {
                  setStatus(BRrenderStatus.fail);
                });
            }
          } catch {
            setStatus(BRrenderStatus.fail);
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.config]);

  useEffect(() => {
    if (props.config) {
      if (betbyRef.current == undefined) {
        if (load.current !== 1) {
          load.current = 1;
          const initializeBetby = async () => {
            try {
              // Guard against undefined config - should not happen due to outer if check, but ensures type safety
              if (!props.config) {
                setStatus(BRrenderStatus.fail);
                return;
              }

              betbyRef.current = new BetbyClientService(
                props.config,
                onTokenExpiredCallback,
                onLoginCallback,
                onPushSearchParamCallback,
                onRegisterCallback,
                onRechargeCallback,
                onSessionRefreshCallback,
              );

              // Wait longer for async initialization to complete
              await new Promise((resolve) => setTimeout(resolve, 500));

              // Check if the client was successfully initialized
              if (betbyRef.current?.client) {
                setStatus(BRrenderStatus.success);
              } else {
                // Wait a bit more and try again
                await new Promise((resolve) => setTimeout(resolve, 1000));
                if (betbyRef.current?.client) {
                  setStatus(BRrenderStatus.success);
                } else {
                  setStatus(BRrenderStatus.fail);
                }
              }
            } catch (error) {
              setStatus(BRrenderStatus.fail);
            }
          };

          initializeBetby();
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (betbyRef.current !== undefined) {
        betbyRef.current.unsubscribe();
      }
    };
  }, []);

  if (status == BRrenderStatus.fail) {
    return (
      <div className="betby-error">
        <span className="betby-error-message">Failed to initialize sportsbook</span>
      </div>
    );
  }

  return <div id="betby"></div>;
}

export default React.memo(function BetbySportsComponent() {
  const [config, setConfig] = useState<BetbyParamters | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kycBlocked, setKycBlocked] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const lastRequestIdRef = useRef(0);

  const isLoggedin = useSelector(
    (app: AppState) => app.user.user?.loggedIn,
    (prev, curr) => prev === curr,
  );
  const currency = useSelector((app: AppState) => app.user.activeCurrency);
  const locale = getContainer().getSettingsService().getActiveLocale();
  const operatorDefaultCurrency = getContainer().getSettingsService().getSettingsData()?.currencies?.[0]?.code ?? "";
  const userLoaded = useSelector((app: AppState) => app.user.userInfoLoaded);

  async function launchSportsBook(lng: string, currencyValue: string): Promise<LaunchBetbyResponse> {
    // Cancel any in-flight request
    if (requestRef.current) {
      requestRef.current.abort();
    }

    // Create a new abort controller and request ID for this request
    requestRef.current = new AbortController();
    const currentRequestId = ++lastRequestIdRef.current;

    try {
      let config: LaunchBetbyResponse;

      if (isLoggedin) {
        config = await getContainer().getSportsbookService().getBetbyGameLaunchUrl(lng, currencyValue);
      } else {
        config = await getContainer().getSportsbookService().getBetbyAnonymousGameLaunchUrl();
      }

      // Only update state if this is the latest request
      if (currentRequestId === lastRequestIdRef.current) {
        return config;
      } else {
        // Discard outdated response
        return Promise.reject(new Error("Outdated request"));
      }
    } catch (error) {
      if (error.name === "AbortError" || error.message === "Outdated request") {
        // This is an expected error, not a real failure
        return Promise.reject(error);
      }
      throw error;
    }
  }

  useEffect(() => {
    // Reset error state on dependency changes
    setError(null);
    setKycBlocked(false);

    // Skip if critical data is missing
    if (!locale.code || !userLoaded) {
      return;
    }

    // Only proceed with valid login state and currency
    const shouldProceed = isLoggedin ? !!currency : true;

    if (!shouldProceed) {
      return;
    }

    setIsLoading(true);

    const currentCurrency = currency || operatorDefaultCurrency;

    launchSportsBook(locale.code, currentCurrency)
      .then((response) => {
        // Launch blocked by pending KYC: no token/session was minted. Show the
        // verify-to-continue modal instead of mounting the Betby SDK.
        if (response.kycRequired === true) {
          setKycBlocked(true);
          setIsLoading(false);
          return;
        }
        setConfig(handleConfig(response, locale.code));
        setIsLoading(false);
      })
      .catch((e) => {
        // Only handle errors that aren't from abortion or outdated requests
        if (e.name !== "AbortError" && e.message !== "Outdated request") {
          setError("Failed to load sportsbook configuration");
          setIsLoading(false);
        }
      });

    // Cleanup function to abort request if component unmounts or dependencies change
    return () => {
      if (requestRef.current) {
        requestRef.current.abort();
        requestRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale.code, currency, userLoaded, isLoggedin]);

  // Launch blocked by pending KYC: render the verify-to-continue modal and do
  // not mount the Betby SDK.
  if (kycBlocked) {
    return <KycBlockedModal onClose={() => setKycBlocked(false)} />;
  }

  // Display proper error if initialization failed
  if (error) {
    return (
      <div className="betby-wrap">
        <div className="betby-error">
          <span className="betby-error-message">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="betby-wrap">
      {!isLoading && config !== undefined && (
        <BetbyApp
          config={config}
          currency={currency || operatorDefaultCurrency}
          lng={locale.code}
        />
      )}
    </div>
  );
});
