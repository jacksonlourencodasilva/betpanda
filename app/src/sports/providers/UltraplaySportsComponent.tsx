import React from "react";
import { getContainer } from "../../ioc/IOCSetup";
import "../SportsView.scss";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import Page from "../../layout/Page";
import { PATH } from "../../onboardingpage/modalview/UserModalController";
import { AppState } from "../../RootReducer";
import { fetchSettings } from "../../settings/SettingsActions";
import { LaunchUrl, Settings } from "../../http/protocol";
import { LoginStatus } from "../../http/Types";
import { ContentModelName, PopupManager } from "../../contenful/types";
import { fetchContent } from "../../contenful/ContentfulActions";
import { Redirect, withRouter, RouteComponentProps } from "react-router";
import { DefaultPageLoader } from "../../DefaultPageLoader";
import KycBlockedModal from "../../core/kyc/KycBlockedModal";

interface Props extends RouteComponentProps {
  settings: Settings;
  fetchSettings: typeof fetchSettings;
  loggedIn?: boolean;
  currency?: string;
  popupManager?: PopupManager;
  fetchContent: typeof fetchContent;
  lng: string;
}

interface State {
  sportsbookUrl?: string | undefined;
  iframeHeight?: number;
  loading: boolean;
  // hideAfterWentToOtherPage: boolean;
  progress: number;
  manualProgressIncrease: boolean;
  loginToBet: boolean;
  kycBlocked?: boolean;
}

export class UltraplaySportsComponent extends React.Component<Props, State> {
  resizeListener!: () => void;
  messageListener!: (e: MessageEvent) => void;
  progressInterval!: NodeJS.Timeout;

  constructor(props: Props) {
    super(props);
    let heightOffset = 80;
    if (window.innerWidth <= 1200) {
      heightOffset = 110;
    }
    this.state = { iframeHeight: window.innerHeight - heightOffset, loading: true, progress: 0, manualProgressIncrease: true, loginToBet: false };
  }

  componentDidMount(): void {
    setTimeout(() => {
      this.setState({ loading: false });
    }, 30000);
    this.startProgress();

    this.messageListener = (e: MessageEvent) => {
      if (e.data.funcName === "loginToPlaceBet" && !this.props.loggedIn) {
        return this.props.history.push({ search: new URLSearchParams({ type: PATH.LOGIN, modal: PATH.MODAL_TYPE }).toString() });
      } else if (e.data.funcName === "iframeItemsLoaded") {
        const iframe = document.getElementById("sportsbook-iframe");
        if (iframe) {
          iframe.style.visibility = "visible";
        }
        this.setState({ progress: 100, manualProgressIncrease: false });
        setTimeout(() => this.setState({ loading: false, progress: 100, manualProgressIncrease: false }, () => clearInterval(this.progressInterval)), 250);
      }
    };
    window.addEventListener("message", this.messageListener);

    this.resizeListener = () => {
      let heightOffset = 80;
      if (window.innerWidth <= 1200) {
        heightOffset = 110;
      }
      this.setState({ iframeHeight: window.innerHeight - heightOffset });
    };
    window.addEventListener("resize", this.resizeListener, false);

    if (this.props.settings == undefined) {
      this.props.fetchSettings();
    }

    const locale = getContainer().getSettingsService().getActiveLocale().code;
    const currencyOnLoad = this.props.currency || "";

    if (this.props.loggedIn) {
      getContainer()
        .getSportsbookService()
        .getUltraplayGameLaunchUrl(currencyOnLoad, locale)
        .then((r: LaunchUrl) => {
          this.handleLaunchResult(r);
        });
    }
    if (!this.props.loggedIn) {
      getContainer()
        .getSportsbookService()
        .getUltraplayAnonymousGameLaunchUrl(locale)
        .then((r: LaunchUrl) => {
          this.handleLaunchResult(r);
        });
    }
  }

  // Apply a launch result: a launch blocked by pending KYC mints no session, so
  // show the verify-to-continue modal instead of loading the sportsbook iframe.
  private handleLaunchResult(r: LaunchUrl) {
    if (r.blockedDueToKyc === true) {
      this.setState({ kycBlocked: true, loading: false });
      return;
    }
    this.setState({ sportsbookUrl: r.url });
  }
  startProgress() {
    let current_progress = 0;
    let step = 0.1;
    // this.setState({progress:0})
    this.progressInterval = setInterval(() => {
      if (this.state.manualProgressIncrease) {
        current_progress += step;
        const progress: number = Math.round((Math.atan(current_progress) / (Math.PI / 2)) * 98 * 1000) / 1000;
        if (this.state.progress > 35) {
          step = 0.4;
        }
        this.setState({ progress: progress });
      }
    }, 200);
  }

  async componentDidUpdate(prevProps: Readonly<Props>) {
    const locale = getContainer().getSettingsService().getActiveLocale().code;

    const loginChanged = prevProps.loggedIn != this.props.loggedIn;
    const currencyChanged = prevProps.currency != this.props.currency;

    if (loginChanged || currencyChanged) {
      await this.setState({ sportsbookUrl: undefined, loading: true, progress: 0, manualProgressIncrease: true, kycBlocked: false });

      let url;

      if (this.props.loggedIn && this.props.currency) {
        url = await getContainer().getSportsbookService().getUltraplayGameLaunchUrl(this.props.currency, locale);
      } else {
        url = await getContainer().getSportsbookService().getUltraplayAnonymousGameLaunchUrl(locale);
      }

      if (url.blockedDueToKyc === true) {
        this.setState({ kycBlocked: true, loading: false });
        return;
      }

      await this.setState({ sportsbookUrl: url.url });
      this.startProgress();
    }
  }
  componentWillUnmount(): void {
    clearInterval(this.progressInterval);

    this.resizeListener && window.removeEventListener("resize", this.resizeListener);
    this.messageListener && window.removeEventListener("message", this.messageListener);
  }

  loadContent() {
    return (
      <iframe
        id="sportsbook-iframe"
        name="sportsbook-iframe"
        scrolling="no"
        width={"100%"}
        height={this.state.iframeHeight}
        className={`sportsbook-iframe ultraplay ${this.props.loggedIn ? "authenticated" : "anonymous"}`}
        frameBorder={0}
        allowFullScreen={false}
        src={this.state.sportsbookUrl}
      />
    );
  }

  render() {
    if (this.state.loginToBet) {
      /* return <Redirect to={"/playnow"} /> */
      return <Redirect to={{ search: new URLSearchParams({ type: "login", modal: "auth" }).toString() }} />;
    }
    if (this.state.kycBlocked) {
      return <KycBlockedModal onClose={() => this.setState({ kycBlocked: false })} />;
    }
    return (
      <div>
        {this.state.loading && (
          <div className="preloader">
            <DefaultPageLoader />
          </div>
        )}
        <Page>{this.loadContent()}</Page>
      </div>
    );
  }
}

const stateToProps = (app: AppState) => {
  return {
    settings: app.settings.settings ? app.settings.settings : {},
    loggedIn: app.user.status == LoginStatus.LOGGED_IN,
    currency: app.user.activeCurrency,
    popupManager: app.contentful.popupManager,
  };
};

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (contentModelName: ContentModelName) => dispatch(fetchContent(contentModelName) as any),
});

const UltraplaySportsComponentWithRouter = withRouter(UltraplaySportsComponent);

export default connect(stateToProps, dispatchToProps)(UltraplaySportsComponentWithRouter);
