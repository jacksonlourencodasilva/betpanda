/* eslint-disable @typescript-eslint/ban-ts-comment */
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import { BetbyBanner, Locale } from "../../contenful/types";
import { isExternalLink } from "../../utils/linkUtils";
import { LaunchBetbyResponse, Settings, SportsbookProvider } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";
import { BetbyParamters, handleConfig, InitializeBetbyConfig } from "../../sports/providers/BetbyClient";
import { getBetbyScriptLineConflict, loadBetbyScript } from "../../sports/providers/betby-script-loader";

interface Props {
  section: BetbyBanner;
}

/**
 * Get the path name for the sportsbook.
 * // example: multiple sportsbook path: /sportsbook/betby
 * // example: single sportsbook path: /sportsbook
 * @param settings
 */
const getPathName = (settings: Settings | undefined) => {
  const multipleSportsbookConfig = settings?.sportsbookConfig;

  const betbyConfig = multipleSportsbookConfig?.enabledConfig
    ? multipleSportsbookConfig?.providers?.find((provider) => provider.provider === SportsbookProvider.BETBY)
    : undefined;

  const configurablePath = betbyConfig?.pathname || "";
  const path = configurablePath ? `/sportsbook/${configurablePath}` : `/sportsbook`;

  return path;
};

const getIsBetbyEnabled = (settings: Settings | undefined) => {
  const isSportsbookEnabled = settings?.sportsbookEnabled;

  // check if betby is main sportsbook provider
  const isBetbySportsbookEnabled = settings?.sportsbookProvider === SportsbookProvider.BETBY;

  // check if betby is one of the multiple sportsbook providers
  const isBetbyInMultipleSportsbook = settings?.sportsbookConfig?.providers?.find((provider) => provider.provider === SportsbookProvider.BETBY);

  return isSportsbookEnabled && (isBetbySportsbookEnabled || isBetbyInMultipleSportsbook);
};

export const BetByBannerWrapper = (props: Props) => {
  const userLoaded = useSelector((app: AppState) => app.user.userInfoLoaded) || false;
  const settings = useSelector((app: AppState) => app.settings.settings);
  const isBetbyEnabled = getIsBetbyEnabled(settings);

  const isLoggedIn =
    useSelector(
      (app: AppState) => app.user.user?.loggedIn,
      (prev, curr) => prev === curr,
    ) || false;
  const activeCurrency = useSelector((app: AppState) => app.user.activeCurrency);
  const currency = useMemo(() => activeCurrency || "EUR", [activeCurrency]);

  const locale = getContainer().getSettingsService().getActiveLocale();
  const path = getPathName(settings);

  // Ensure the component doesn't render or mount until userLoaded is true
  if (!userLoaded || !isBetbyEnabled) {
    return null;
  }

  return (
    <div className={"betbyBannerSectionComponent"}>
      <div className={"container"}>
        <div className="section-outer">
          <div className="inner-section desktop">
            <BetByBanner
              section={props.section}
              path={path}
              locale={locale}
              loggedIn={isLoggedIn}
              currency={currency}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface BetByBannerProps {
  section: BetbyBanner;
  path: string;
  loggedIn: boolean;
  currency: string;
  locale: Locale;
}

const generateElementId = (length: number): string => {
  const randomString = Math.random()
    .toString(36)
    .substring(2, 2 + length);
  return `strapi_banner_${randomString}`;
};

const BetByBanner = (props: BetByBannerProps) => {
  const history = useHistory();
  const [config, setConfig] = useState<BetbyParamters>();
  const btRendererRef = useRef<BTRenderer | undefined>(undefined);
  const bannerRef = useRef<HTMLDivElement | null>(null);

  // this must be unique for each instance of the component
  const htmlIdTag = useRef(generateElementId(10)).current;

  // Fetch and set betby config
  useEffect(() => {
    let ignore = false;
    const fetchAndSetBetbyConfig = async () => {
      try {
        let fetchedConfig: LaunchBetbyResponse | undefined = undefined;
        if (props.loggedIn) {
          fetchedConfig = await getContainer().getSportsbookService().getBetbyGameLaunchUrl(props.locale.code, props.currency);
        } else {
          fetchedConfig = await getContainer().getSportsbookService().getBetbyAnonymousGameLaunchUrl();
        }
        if (!ignore) setConfig(handleConfig(fetchedConfig, props.locale.code));
      } catch (e) {
        e;
      }
    };

    fetchAndSetBetbyConfig();
    return () => {
      ignore = true;
    };
  }, [props.loggedIn, props.currency, props.locale.code]);

  // Render Betby banner
  useEffect(() => {
    if (!config?.config) {
      return;
    }

    // in betby backoffice, a banner config can apply to multiple placeholders like 'operator_page1', 'operator_page2', etc.
    // in cms, a betby banner component can only have one placeholder
    const placeholder = props.section.place_holder;
    const path = props.path;
    const scriptUrl = config.scriptUrl;

    const waitForBTRenderer = (): Promise<void> => {
      void loadBetbyScript(scriptUrl).catch(() => {
        // Injection failures surface through the polling timeout below.
      });
      return new Promise((resolve, reject) => {
        // Check if BTRenderer is already available
        if (typeof BTRenderer !== "undefined") {
          resolve();

          return;
        }

        // Set up a polling mechanism to wait for BTRenderer
        const maxAttempts = 30; // 3 seconds (30 * 100ms)
        let attempts = 0;
        let timeoutId: NodeJS.Timeout;

        const checkBTRenderer = () => {
          attempts++;

          if (typeof BTRenderer !== "undefined") {
            if (timeoutId) clearTimeout(timeoutId);
            resolve();
          } else if (attempts >= maxAttempts) {
            reject(new Error("BTRenderer script failed to load within 3 seconds"));
          } else {
            timeoutId = setTimeout(checkBTRenderer, 100);
          }
        };

        checkBTRenderer();
      });
    };

    const waitForTargetElement = (): Promise<void> => {
      return new Promise((resolve) => {
        // Check if target element is already available
        if (bannerRef.current) {
          resolve();
          return;
        }

        // Set up a polling mechanism to wait for target element
        const maxAttempts = 20; // 2 seconds (20 * 100ms)
        let attempts = 0;
        let timeoutId: NodeJS.Timeout;

        const checkTargetElement = () => {
          attempts++;

          if (bannerRef.current) {
            if (timeoutId) clearTimeout(timeoutId);
            resolve();
          } else if (attempts >= maxAttempts) {
            resolve();
          } else {
            timeoutId = setTimeout(checkTargetElement, 100);
          }
        };

        checkTargetElement();
      });
    };

    const onSessionRefresh = async (): Promise<void> => {
      try {
        const fetchedConfig = props.loggedIn
          ? await getContainer().getSportsbookService().getBetbyGameLaunchUrl(props.locale.code, props.currency)
          : await getContainer().getSportsbookService().getBetbyAnonymousGameLaunchUrl();
        setConfig(handleConfig(fetchedConfig, props.locale.code));
      } catch {
        // silently fail - banner is non-critical
      }
    };

    const renderBetByBanner = async (config: InitializeBetbyConfig) => {
      try {
        // Unlike the sportsbook page, a decorative banner must never reload the page under
        // the reader — so a renderer belonging to another line simply leaves it unrendered.
        if (getBetbyScriptLineConflict(scriptUrl)) {
          return;
        }
        await waitForBTRenderer();
        await waitForTargetElement();
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        btRendererRef.current = new BTRenderer().initialize({
          brand_id: config.brand_id,
          token: config.token,
          lang: config.lang,
          target: bannerRef.current,
          themeName: config.themeName,
          onSessionRefresh,
          widgetName: "promo",
          widgetParams: {
            placeholder: placeholder,
            onBannerClick: (args: { url: string; customAction: boolean }) => {
              if (args.customAction) {
                if (isExternalLink(args.url)) {
                  const url = args.url.startsWith("www.") ? `https://${args.url}` : args.url;
                  window.open(url, "_blank", "noopener,noreferrer");
                  return;
                }
                history.push(args.url);
                return;
              }

              history.push({
                pathname: path,
                search: new URLSearchParams({ "bt-path": args.url }).toString(),
              });
            },
          },
        });
      } catch (e) {
        // Banner initialization failed - silently fail as banners are non-critical
      }
    };
    renderBetByBanner(config.config);
    return () => {
      // @ts-ignore
      btRendererRef.current?.kill();
      btRendererRef.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  return (
    <>
      <div
        ref={bannerRef}
        id={htmlIdTag}
      />
    </>
  );
};
