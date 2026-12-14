import { Component, lazy, Suspense } from "react";
import { isIOS } from "react-device-detect";
import "react-notifications-component/dist/theme.css";
import { connect, Provider } from "react-redux";
import { BrowserRouter as Router, Redirect, Route, Switch } from "react-router-dom";
import { AccountPage } from "./account/AccountPage";
import { init as initAnalytics, RouteAnalytics } from "./Analytics";
import "./App.css";
import { JackpotData } from "./casino/JackpotData";
import BlinkCasinoGameView from "./casino/ui/game/blink/BlinkCasinoGameView";
import { MobileGamePreview } from "./casino/ui/MobileGamePreview";
import { GlobalContentComponent } from "./contenful/GlobalContentComponent";
import { FeatureFlagProvider } from "./core/feature-flags/FeatureFlagContext";
import { CountryBlock } from "./CountryBlock";
import ErrorPage from "./errorpage/ErrorPage";
import GlifeExternalLinkDisclaimer from "./glife/GlifeExternalLinkDisclaimer";
import { GlifeLandingPage } from "./glife/GlifeLandingPage";
import GlifeResetPassword from "./glife/GlifeResetPassword";
import GlifeTopupDisclaimer from "./glife/GlifeTopupDisclaimer";
import { AppContext, AppMode, CasinoGameInfo } from "./http/protocol";
import { getContainer } from "./ioc/IOCSetup";
import { Maintenance } from "./Maintenance";
import MayaMiniAppLogin from "./mayaminiapp/MayaMiniAppLogin";
import UserModalController, { PATH } from "./onboardingpage/modalview/UserModalController";
import VerifyEmailByLinkAccount from "./onboardingpage/VerifyEmailByLink";
import { applyOperatorRoutes, resolveOperatorRoutes } from "./operator/_core/operator-routes";
import OriginalsView from "./originals/OriginalsView";
import { PopupComponent } from "./popup/PopupComponent";
import { PopupStatus } from "./popup/PopupReducer";
import { ReCaptcha } from "./ReCaptcha";
import { AppState, getStore } from "./RootReducer";
import RouteChanges from "./RouteChanges";
import { EXTERNAL_WIDGET_PATHS } from "./routing/externalWidgetPaths";
import MenuLayoutRoutes, { MenuLayoutRoute } from "./routing/MenuLayoutRoutes";
import RoutingUtils from "./routing/RoutingUtils";
import { applyRuntimeRoutes } from "./routing/runtime/runtimeRouteMerge";
import { getRuntimeRoutes } from "./routing/runtime/runtimeRouteSource";
import { SettingsService } from "./settings/SettingsService";
import Sportsbook from "./sports/Sportsbook";
import SportsbooksProvider from "./sports/SportsbooksProvider";
import { SuspenseLoaders } from "./SuspenseLoaders";
import { ToastHandler } from "./toasts/toasts";
import BalanceUpdater from "./ui/BalanceUpdater";
import CashierModal from "./ui/CashierModal";
import CountryBlocked from "./ui/CountryBlocked";
import { FreshChatButton } from "./ui/FreshChatButton";
import FreshChatWidget from "./ui/FreshChatWidget";
import ZendeskWidget from "./ui/ZendeskWidget";
import ErrorBoundary from "./storepage/ErrorBoundary";
import LoginModal from "./ui/LoginModal";
import MenusLayout from "./ui/navigation/MenuLayout";
import NotificationsModal from "./ui/notifications/NotificationsModal";
import MayaPaymentAuth from "./ui/paymentproviders/MayaPaymentAuth";
import UserDetails from "./ui/UserDetails";
import WindowSizeContainer from "./ui/WindowSizeContainer";

import LastVisitedRoute from "./user/LastVisitedRoute";
import LoginRedirect from "./user/LoginRedirect";
import { HeaderContributor } from "./utils/HeaderContributor";
import { ContextClass, getContextClass } from "./utils/utils";
import Widgets from "./Widgets";
import { SsoLandingPage } from "./sso/SsoLandingPage";

const SsoHandler = lazy(() => import("./sso/SsoHandler"));
const WidgetMessageListener = lazy(() => import("./core/ui/organisms/Widget/WidgetMessageListener"));
const BrandStyles = lazy(() => import("./brand/BrandStyles"));
const LandingPage = lazy(() => import("./landingpage/LandingPage"));
const DynamicLandingPage = lazy(() => import("./landingpage/DynamicLandingPage"));
const CasinoPageWrapper = lazy(() => import("./casino/ui/CasinoPage"));
const RacingView = lazy(() => import("./racing/RacingView"));
const ExitPayment = lazy(() => import("./ui/paymentproviders/ExitPayment"));
const PokerDesktop = lazy(() => import("./poker/PokerDesktop"));
const OnboardingAppView = lazy(() => import("./onboardingpage/modalview/OnboardingAppView"));
const PlayPoker = lazy(() => import("./poker/PlayPoker"));
const ExitSports = lazy(() => import("./sports/ExitSports"));
const PokerView = lazy(() => import("./poker/PokerView"));
const RegisterSuccess = lazy(() => import("./user/ui/RegisterSuccess"));
const Withdraw = lazy(() => import("./ui/Withdraw"));
const ResetPasswordPage = lazy(() => import("./onboardingpage/resetPasswordPage/ResetPasswordPage"));
const ExitCasinoGame = lazy(() => import("./casino/ui/game/ExitCasinoGame"));
const CasinoGameView = lazy(() => import("./casino/ui/game/CasinoGameView"));
const ExitPoker = lazy(() => import("./poker/ExitPoker"));
const ChooseScreenNameView = lazy(() => import("./user/ui/ChooseScreenNameView"));
const InfoPageView = lazy(() => import("./ui/InfoPageView"));
const MfaPage = lazy(() => import("./profilepage/MfaPage"));
const PromoPageView = lazy(() => import("./promopage/PromoPageView"));
const NewsPage = lazy(() => import("./news/NewsPage"));
const ArticleView = lazy(() => import("./news/ArticleView"));
const NotFoundPage = lazy(() => import("./notfoundpage/NotFoundPage"));
const MayaMiniAppView = lazy(() => import("./mayaminiapp/MayaMiniAppView"));
const GlifeView = lazy(() => import("./glife/GlifeView"));
const GlifeExternalLinkView = lazy(() => import("./glife/GlifeExternalLinkView"));
const GlifeAppLogin = lazy(() => import("./glife/GlifeAppLogin"));

// The app's own routes, and the single source of truth for every route rendered inside
// <MenusLayout>. Both the gate (MENU_LAYOUT_GATE_PATHS) and the inner <Switch>
// derive from MENU_LAYOUT_RUNTIME_ROUTES below — which is this array itself unless an operator
// is pinned or the container declares a route — so they cannot drift. Order matters: the inner
// <Switch> is first-match-wins.
const MENU_LAYOUT_ROUTES: MenuLayoutRoute[] = [
  {
    path: "/playnow/resetpassword/:address/:token",
    component: ResetPasswordPage,
    footer: false,
  },
  { path: "/playnow/resetpassword", component: ResetPasswordPage, footer: false },
  { path: "/app", component: OnboardingAppView, footer: false },
  { path: "/blocked/:country", component: CountryBlocked, footer: false },
  { path: "/casino/play/:gameId/:name/:mode?", component: CasinoGameView, footer: false },
  { path: "/originals/:name/:mode?", component: BlinkCasinoGameView, footer: false },
  { path: "/casino/exit", component: ExitCasinoGame, footer: false },
  { path: "/sso/:loginType", component: SsoLandingPage, footer: false },
  { path: "/payment/maya/auth", component: MayaPaymentAuth, footer: false },
  {
    path: ["/casino", "/casino/search", "/casino/:tabId/:tabName", "/casino/page/:pageId/:pageName/:tabId?/:tabName?", "/casino/category/:catId?/:catName?"],
    component: CasinoPageWrapper,
  },
  { path: "/info/:page", component: InfoPageView },
  { path: "/promo/:id", component: PromoPageView },
  { path: "/profile/2fa", component: MfaPage, footer: false },
  { path: "/poker/exit", component: ExitPoker, footer: false },
  { path: "/sportsbook/exit", component: ExitSports, footer: false },
  { path: "/register/success", component: RegisterSuccess, footer: false },
  { path: "/poker/desktop", component: PokerDesktop, footer: false },
  { path: "/poker", component: PokerView },
  { path: "/poker/play", component: PlayPoker },
  { path: "/choose-screen-name", component: ChooseScreenNameView, footer: false },
  {
    path: "/sportsbook",
    component: Sportsbook,
    enabled: (settings) => !!(settings && settings.sportsbookEnabled),
  },
  {
    path: "/sportsbook/:provider",
    component: SportsbooksProvider,
    enabled: (settings) => !!(settings && settings.sportsbookEnabled),
  },
  { path: "/racing", component: RacingView, footer: false },
  { path: "/withdraw", component: Withdraw, footer: false },
  { path: "/news", component: NewsPage },
  { path: "/news/:slug", component: ArticleView },
  { path: "/landing-page/:nameId", component: DynamicLandingPage },
  { path: "/", component: LandingPage },
  { path: "/account/:section?/:subsection?", component: AccountPage },
  {
    path: "/brand-styles/:section?/:subsection?/:subsubsection?",
    component: BrandStyles,
    footer: false,
  },
  { path: "/verifylink", component: VerifyEmailByLinkAccount, footer: false },
  {
    path: "/originals",
    component: OriginalsView,
    enabled: (settings) => !!(settings && settings.originalsEnabled),
  },
];

// Operator identity is compile-time only, so the merged table is a module-eval
// constant. The typeof guard is the fold point, not a redundant safety check:
// __NANO_OPERATOR__ is substituted as the literal `undefined` in an unpinned
// build, so this whole branch is statically dead and the seam's route module
// leaves the artifact entirely rather than shipping as inert bytes. Calling
// through unconditionally would retain it — correct, but no longer absent.
//
// Exactly one expression in this file may reference __NANO_OPERATOR__ or any
// _core runtime export; everything below derives from its result, and type-only
// imports are exempt. A second call site — a seam helper that builds the path
// arrays, say — is unguarded, so it keeps the seam's route module in every
// unpinned artifact while lint, unit tests and behavioural tests all stay green.
// Nothing else catches that short of attributing a sourcemap by hand, so the rule is scanned off
// this file's source in operator-source-shape.test.ts (docs/architecture/operator-seam.md § 7).
const MENU_LAYOUT_MERGED_ROUTES: MenuLayoutRoute[] =
  typeof __NANO_OPERATOR__ === "string" ? applyOperatorRoutes(MENU_LAYOUT_ROUTES, resolveOperatorRoutes()) : MENU_LAYOUT_ROUTES;

// Container-configured routes, layered onto the compile-time result: one artifact serves every
// operator, and which addresses a container answers is decided by its deploy config rather than by
// its build. The declaration is read here, at module evaluation, because the bootstrap fills that
// store before it imports this module — the tables below are constants computed once, so nothing
// has to become reactive for a value written once and never changed again. Nothing configured
// returns the table it was handed, identically.
const MENU_LAYOUT_RUNTIME_ROUTES: MenuLayoutRoute[] = applyRuntimeRoutes(MENU_LAYOUT_MERGED_ROUTES, getRuntimeRoutes());

// Gate: every pattern flattened, unconditionally (conditionals included — see note above).
// Derived from the last table in the chain, which is what makes a declared address reachable by
// the gate at all — deriving from an earlier one would 404 it before the inner <Switch> ever saw
// it. With no operator pinned and nothing configured, that table is MENU_LAYOUT_ROUTES itself.
// Exported so the externally-rendered widget addresses can be asserted absent from it: a route
// declared in MENU_LAYOUT_ROUTES would render a component where those addresses need an empty body
// for the widget to draw into.
export const MENU_LAYOUT_PATHS: string[] = MENU_LAYOUT_RUNTIME_ROUTES.flatMap((route) => (Array.isArray(route.path) ? route.path : [route.path]));

// Pages that emit their own canonical and hreflang links with the rest of their head, or must emit
// none (/casino/search), so the site-wide HeaderContributor stays off their routes: a page may carry
// one canonical. Keyed by component and read off the last table, so a route an operator or the
// container hands to another component gets the site-wide canonical back.
const OWN_CANONICAL_COMPONENTS: MenuLayoutRoute["component"][] = [CasinoPageWrapper, CasinoGameView, BlinkCasinoGameView];
const OWN_CANONICAL_PATHS: string[] = MENU_LAYOUT_RUNTIME_ROUTES.filter((route) => OWN_CANONICAL_COMPONENTS.includes(route.component)).flatMap((route) =>
  Array.isArray(route.path) ? route.path : [route.path],
);

// The gate the router actually consumes, widened by the externally-rendered widget addresses.
// Exported so a test asserts against this array rather than a reconstruction of it — a copy would
// stay green if the widget addresses were dropped from here, which sends every one of them to the
// 404 catch-all.
export const MENU_LAYOUT_GATE_PATHS: string[] = [...MENU_LAYOUT_PATHS, ...EXTERNAL_WIDGET_PATHS];

//library.add(faBars, faEye, faEyeSlash, faChevronLeft);
type IosIcon = {
  type: string;
  size: string;
  href: string;
};
type IosSplashscreen = {
  type: string;
  width: string;
  height: string;
  pixelRatio: string;
  href: string;
};

type IosMedia = {
  icons: IosIcon[];
  splashScreens: IosSplashscreen[];
};

interface Props {
  locale?: string;
  mobile?: boolean;
  loggedIn?: boolean;
  mobilePreviewGame?: CasinoGameInfo;
  isBlocked?: boolean;
  isGlifeDisclaimerShowing?: boolean;
  appContext?: AppContext;
  appMode?: AppMode;
}

export const App = (props: { locale?: string }) => {
  return (
    <Provider store={getStore()}>
      <FeatureFlagProvider>
        <AppWrapper locale={props.locale} />
      </FeatureFlagProvider>
    </Provider>
  );
};

class AppWrapperImpl extends Component<Props> {
  settings: SettingsService;
  constructor(props: Props) {
    super(props);
    this.settings = getContainer().getSettingsService();
  }

  componentDidMount() {
    const attributes = "width=device-width, initial-scale=1, shrink-to-fit=no, maximum-scale=1, user-scalable=no";
    const existingMetaViewport: NodeListOf<HTMLMetaElement> = document.querySelectorAll('meta[name="viewport"]');
    const explicitAppModeParam = new URLSearchParams(document.location.search).get("appMode");
    const explicitAppMode = AppMode[explicitAppModeParam as keyof typeof AppMode];

    if (explicitAppMode == AppMode.EMBEDDED || explicitAppMode == AppMode.NATIVE) {
      existingMetaViewport.forEach((_, i) => {
        existingMetaViewport[i].remove();
      });

      const metaViewport = document.createElement("meta");
      metaViewport.content = attributes;
      metaViewport.id = "viewport";
      metaViewport.name = "viewport";
      document.getElementsByTagName("head")[0].appendChild(metaViewport);

      let appMode;
      if (explicitAppMode) {
        appMode = explicitAppMode;
      } else {
        appMode = AppMode.NONE;
      }

      document.body.classList.add(`mode-${appMode.toLowerCase()}`);
    }

    isIOS && this.setIosMedia();
    if (!document.location.pathname.includes("poker")) {
      localStorage.setItem("loadPoker", "false");
    }
  }

  componentDidUpdate(): void {
    if (this.props.appContext !== undefined) {
      const { particular, common }: ContextClass = getContextClass(this.props.appContext, this.props.appMode);
      document.body.classList.add(particular);
      document.body.classList.add(common);
    }
  }

  setIosMedia() {
    const iosMediaJSON: IosMedia = this.settings.settingsData && this.settings.settingsData.iosMediaJSON && JSON.parse(this.settings.settingsData.iosMediaJSON);
    //Set app icon
    const iconLink: HTMLLinkElement = document.createElement("link");
    iconLink.rel = "apple-touch-icon";
    if (iosMediaJSON && iosMediaJSON.icons && iosMediaJSON.icons.length > 0 && iosMediaJSON.icons[0].href) {
      iconLink.href = iosMediaJSON.icons[0].href;
    }
    document.head.appendChild(iconLink);

    //set app splashscreens
    iosMediaJSON &&
      iosMediaJSON.splashScreens &&
      iosMediaJSON.splashScreens.map((screen) => {
        const splashscreen: HTMLLinkElement = document.createElement("link");
        if (screen.href) {
          splashscreen.href = screen.href;
        }
        splashscreen.media = `(device-width: ${screen.width}) and (device-height: ${screen.height}) and (-webkit-device-pixel-ratio: ${screen.pixelRatio}) and (orientation: portrait)`;
        splashscreen.rel = "apple-touch-startup-image";
        document.head.appendChild(splashscreen);
      });
    document.body.classList.add("ios");
  }

  render() {
    const settings = this.settings.settingsData;
    const mobile = this.props.mobile;
    const countryIsBlocked = this.props.isBlocked;

    return (
      <Router basename={this.props.locale ? "/" + this.props.locale : ""}>
        {settings && settings.freshChatEnabled && <FreshChatWidget />}
        {settings && settings.freshChatEnabled && <FreshChatButton />}
        {settings && settings.zendeskEnabled && (
          <ErrorBoundary>
            <ZendeskWidget />
          </ErrorBoundary>
        )}
        <CountryBlock />
        <Maintenance />
        <RoutingUtils />
        {settings?.canonicalBaseUrl && (
          <HeaderContributor
            locale={this.props.locale}
            canonicalBaseUrl={settings.canonicalBaseUrl}
            ownCanonicalPaths={OWN_CANONICAL_PATHS}
          />
        )}
        {!countryIsBlocked && (
          <>
            {settings && initAnalytics(settings) && <RouteAnalytics />}
            {settings && settings.reCaptchaSettings?.enabled && <ReCaptcha siteKey={settings.reCaptchaSettings.siteKey} />}
            {settings?.casinoEnabled && <JackpotData />}
            {this.props.loggedIn && <CashierModal />}
            <Widgets />
            <GlobalContentComponent />
            <RouteChanges />
            <ToastHandler />
            <UserDetails />
            <LoginModal />
            <NotificationsModal />
            <LastVisitedRoute />
            <LoginRedirect />
            <BalanceUpdater />
            <WindowSizeContainer />
            <UserModalController />
            <SsoHandler googleOneTapSettings={settings?.googleOneTapSettings} />
            <WidgetMessageListener />
            <Route
              exact
              path={["/casino/:tabId?/:name?", "/casino/:search?", "/casino/page/:pageId?/:pageName?/:tabId?/:tabName?", "/casino/category/:catId?/:catName?"]}
            >
              {mobile && this.props.mobilePreviewGame && !this.props.isGlifeDisclaimerShowing && <MobileGamePreview />}
            </Route>
            <Route
              exact
              path={["/", "/poker", "/casino", "/sports", "/racing"]}
            >
              <PopupComponent />
            </Route>
            <GlifeExternalLinkDisclaimer />
            <GlifeTopupDisclaimer />
          </>
        )}
        <Suspense fallback={<SuspenseLoaders />}>
          <Switch>
            <Route
              exact
              path="/mayaminiapp"
              component={MayaMiniAppView}
            />
            <Route
              exact
              path="/mayaminiapp/login"
              component={MayaMiniAppLogin}
            />
            <Route
              exact
              path="/glife"
              component={GlifeView}
            />
            <Route
              exact
              path="/glife/external-link"
              component={GlifeExternalLinkView}
            />
            <Route
              exact
              path="/glife/login"
              component={GlifeAppLogin}
            />
            <Route
              exact
              path="/glife/reset-password"
              component={GlifeResetPassword}
            />
            <Route
              exact
              path="/glife-landingpage"
              component={GlifeLandingPage}
            />
            <Route
              path="/error-page/:errorType"
              component={ErrorPage}
            />
            {/* Payment return page. Standalone (outside MenusLayout) so the provider's redirect back
                does not load the full app — nav, balance, games — inside the payment window/frame. */}
            <Route
              exact
              path="/payment/exit/:result"
              component={ExitPayment}
            />
            {/* Login and registration exist only as query-string modals, but these addresses are still
                reached from outside the app through old links and bookmarks, so they open the modal
                on home instead of falling through to the 404. */}
            <Route
              exact
              path={["/login", "/playnow/login"]}
            >
              <Redirect to={{ pathname: "/", search: new URLSearchParams({ type: PATH.LOGIN, modal: PATH.MODAL_TYPE }).toString() }} />
            </Route>
            <Route
              exact
              path={["/signup", "/playnow/signup"]}
            >
              <Redirect to={{ pathname: "/", search: new URLSearchParams({ type: PATH.REGISTRATION, modal: PATH.MODAL_TYPE }).toString() }} />
            </Route>
            {/* Exact and scoped to declared addresses only, so an unrecognised URL falls through
                to the bare catch-all below rather than entering MenusLayout and rendering blank.
                EXTERNAL_WIDGET_PATHS widens the gate only: those addresses have no route in the
                inner Switch, so they get chrome plus an empty body for the widget to fill. */}
            <Route
              exact
              path={MENU_LAYOUT_GATE_PATHS}
            >
              <MenusLayout>
                <MenuLayoutRoutes
                  routes={MENU_LAYOUT_RUNTIME_ROUTES}
                  settings={settings}
                />
              </MenusLayout>
            </Route>
            {/* Bare catch-all — the LAST child of the outer <Switch>, OUTSIDE <MenusLayout>.
                Renders the 404 (no nav/footer/side-menu) for /404 and any path that did not
                match MENU_LAYOUT_PATHS or the routes above it. */}
            <Route component={NotFoundPage} />
          </Switch>
        </Suspense>
      </Router>
    );
  }
}
const AppWrapper = connect((state: AppState, own: Props) => {
  return {
    mobile: state.settings.mobile,
    locale: own.locale,
    loggedIn: state.user.user?.loggedIn,
    mobilePreviewGame: state.navigation.mobilePreviewGame,
    isBlocked: state.settings.isBlocked,
    isGlifeDisclaimerShowing: state.popup.popupStatus === PopupStatus.GLIFE_EXTERNAL_LINK_DISCLAIMER,
    appContext: state.settings.appContext,
    appMode: state.user.appMode,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
})(AppWrapperImpl as any);

export default App;
