import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentStatus } from "../contenful/ContentfulReducer";
import { ContentModelName } from "../contenful/types";
import useBlockNavigation from "../core/utils/useBlockNavigation";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import { showCashier } from "../payments/DepositActions";
import { CashierSection } from "../payments/PaymentsReducer";
import { AppState, useAppSelector } from "../RootReducer";
import { getStatusForContent } from "../selectors/content-selectors";
import { getActiveBalance } from "../selectors/payments-selectors";
import { BrandButton } from "../ui/buttons/buttons";
import { BrandLogo } from "../ui/navigation/BrandLogo";
import { useGlifeOpenExternalLink } from "./useGlifeOpenExternalLink";
import "./GlifeLandingPage.scss";
import { getLoggedIn } from "../selectors/user-selectors";
import { setPopupStatus } from "../popup/PopupActions";
import { PopupStatus } from "../popup/PopupReducer";
import { useGlifeDeferredSignup, GLIFE_SIGNUP_STATUS } from "./useGlifeDeferredSignup";
import { Spinner } from "react-bootstrap";
import MetaHelmet from "../utils/MetaHelmet";
import { Link } from "react-router-dom";

export const GlifeLandingPage: React.FC = () => {
  const dispatch = useDispatch();
  const balance = useSelector((state: AppState) => getActiveBalance(state)?.balance?.amount || 0);
  const { openExternalLink } = useGlifeOpenExternalLink();
  const global = useAppSelector((s) => s.contentful.global);
  const bannerStatus = useSelector((app: AppState) => getStatusForContent(app, ContentModelName.APP_LANDING_PAGE));
  const landingPage = useAppSelector((app: AppState) => app.contentful.appLandingPage);
  const loggedIn = useAppSelector((s) => getLoggedIn(s));
  const settingsService = getContainer().getSettingsService();
  const loginRedirectUrl = settingsService.settingsData?.loginRedirectUrl;
  // Sourced from operator config (stable across reloads) rather than the glife/embedded Redux flags,
  // which are only set when entering via /glife — a direct load of this route would otherwise fall
  // back to MetaHelmet's literal title prop.
  const pageTitle = settingsService.getAppModeTitle() || settingsService.settingsData?.title || "";
  const loading = bannerStatus === ContentStatus.IN_PROGRESS && !landingPage?.topDynamicContent;
  const openTopupDisclaimer = () => dispatch(setPopupStatus(PopupStatus.GLIFE_TOPUP_DISCLAIMER));
  const { handleTopup, signupStatus } = useGlifeDeferredSignup();
  const isLoading = signupStatus === GLIFE_SIGNUP_STATUS.LOADING;
  const isError = signupStatus === GLIFE_SIGNUP_STATUS.ERROR;
  useBlockNavigation((pathname) => {
    onOpenExternalLink(pathname);
    return false;
  });

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchAndParseContent(ContentModelName.APP_LANDING_PAGE, getContainer().getSettingsService().getActiveLocale().code, false) as any);
  }, [dispatch, landingPage]);

  const handleWithdraw = () => {
    dispatch(showCashier(true, CashierSection.WITHDRAW));
  };

  const handleDeposit = () => {
    if (!loggedIn) {
      return handleTopup({ onSuccess: () => dispatch(showCashier(true, CashierSection.DEPOSIT)) });
    }
    dispatch(showCashier(true, CashierSection.DEPOSIT));
  };

  const onOpenExternalLink = (path: string | undefined) => {
    if (!loggedIn) {
      return openTopupDisclaimer();
    }
    if (path == null) {
      return openExternalLink(loginRedirectUrl ?? "/");
    }
    openExternalLink(path);
  };

  return (
    <>
      <MetaHelmet title={pageTitle} />
      <div className="glife-page-container">
        <div className="glife-page-wrapper">
          <header className="glife-main-header glife-mobile">{global && <BrandLogo global={global} />}</header>

          <div className="glife-content-wrapper">
            {loading && <div className="carousel-loader"></div>}
            {!loading && (
              <DynamicContentView
                dynamicContent={landingPage?.topDynamicContent}
                loggedIn={loggedIn}
              />
            )}

            <div className="glife-balance-section">
              <div className="glife-balance-header">{t("glifeLandingpage.glife-balance")}</div>
              <div className="glife-balance-amount">
                {balance.toLocaleString()}
                <span className="glife-currency">P</span>
              </div>
              <div className="glife-button-group">
                {loggedIn && (
                  <BrandButton
                    className="btn btn-secondary small withdraw"
                    onClick={handleWithdraw}
                  >
                    {t("glifeLandingpage.withdrawal")}
                  </BrandButton>
                )}
                <BrandButton
                  className="btn btn-cta small deposit"
                  onClick={handleDeposit}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Spinner
                      animation="border"
                      variant="light"
                    />
                  ) : (
                    t("glifeLandingpage.deposit-button-top-up")
                  )}
                </BrandButton>
              </div>
              {isError && <p className="text-danger text-center mb-0">{t("glife.disclaimer.topup-error")}</p>}
            </div>

            <div className="glife-games-section">
              <div className="glife-section-header">
                <h2>{t("glifeLandingpage.games")}</h2>
                <Link
                  to="/"
                  className="glife-see-all"
                >
                  {t("glifeLandingpage.see-all")}
                </Link>
              </div>
              <div className="glife-game-grid">
                {landingPage?.links?.map((link) => (
                  <Link
                    key={link._id}
                    className="glife-game-card"
                    to={link.linkUrl || "#"}
                    style={{ backgroundImage: `url(${link.linkImage?.fields?.file?.url})` }}
                    aria-label="Game link"
                  >
                    <span className="sr-only">Game link</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
