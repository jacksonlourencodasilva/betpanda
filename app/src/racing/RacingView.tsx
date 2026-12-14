import React from "react";
import "./RacingView.scss";
import { connect, useSelector } from "react-redux";
import { Dispatch } from "redux";
import { LaunchUrl, Settings } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { getContainer } from "../ioc/IOCSetup";
import { t } from "../i18n";
import Page from "../layout/Page";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import { getActiveRacingMaintenance } from "../selectors/settings-selectors";
import { ProductMaintenance } from "../ProductMaintenance";
import MetaHelmet from "../utils/MetaHelmet";
import { DefaultPageLoader } from "../DefaultPageLoader";

type Props = {
  settings: Settings;
  fetchSettings: typeof fetchSettings;
  loggedIn?: boolean;
  currency?: string;
  isMobile?: boolean;
};

interface State {
  racingUrl?: string;
  iframeHeight?: number;
  failedToGetUrl: boolean;
  loading: boolean;
  manualProgressIncrease: boolean;
  progress: number;
}

export class RacingView extends React.Component<Props, State> {
  progressInterval: NodeJS.Timeout | undefined;

  constructor(props: Props) {
    super(props);
    this.state = { iframeHeight: 1800, failedToGetUrl: false, loading: true, progress: 0, manualProgressIncrease: true };
  }
  componentDidMount(): void {
    this.updateIframeHeight();
    window.addEventListener("resize", this.updateIframeHeight);
    this.props.loggedIn && localStorage.setItem("lastProductUsed", "racing");

    let current_progress = 0;
    let step = 1;
    this.progressInterval = setInterval(() => {
      if (this.state.manualProgressIncrease) {
        current_progress += step;
        const progress: number = Math.round((Math.atan(current_progress) / (Math.PI / 2)) * 98 * 1000) / 1000;
        if (this.state.progress > 75) {
          step = 0.4;
        }
        this.setState({ progress: progress });
      }
    }, 200);

    if (this.props.settings == undefined) {
      this.props.fetchSettings();
    }

    const locale = getContainer().getSettingsService().getActiveLocale().code;
    if (this.props.loggedIn && this.props.currency) {
      getContainer()
        .getRacingService()
        .getGameLaunchUrl(this.props.currency, locale)
        .then((r: LaunchUrl) => {
          this.setState({ racingUrl: r.url, failedToGetUrl: false });
        })
        .catch(() => {
          this.setState({ failedToGetUrl: true });
        });
    } else {
      getContainer()
        .getRacingService()
        .getAnonymousGameLaunchUrl(locale)
        .then((r: LaunchUrl) => {
          this.setState({ racingUrl: r.url, failedToGetUrl: false });
        })
        .catch(() => {
          this.setState({ failedToGetUrl: true });
        });
    }
  }

  updateIframeHeight = () => {
    const header = document.querySelector("#mainNav.main-menu-container.header");
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const availableHeight = window.innerHeight - (headerHeight + 10);
    this.setState({ iframeHeight: availableHeight });
  };

  componentDidUpdate(prevProps: Readonly<Props>): void {
    if (prevProps.currency != this.props.currency) {
      if (this.props.loggedIn == true && this.state.failedToGetUrl == false && this.props.currency != undefined) {
        const locale = getContainer().getSettingsService().getActiveLocale().code;
        getContainer()
          .getRacingService()
          .getGameLaunchUrl(this.props.currency, locale)
          .then((r: LaunchUrl) => {
            this.setState({ racingUrl: r.url });
          })
          .catch(() => {
            this.setState({ failedToGetUrl: true });
          });
      }
    }
  }

  componentWillUnmount(): void {
    window.removeEventListener("resize", this.updateIframeHeight);
  }

  toogleLoadingOff() {
    setTimeout(() => {
      return this.setState({ loading: false, manualProgressIncrease: false, progress: 100 }, () => clearInterval(this.progressInterval));
    }, 1000);
  }

  renderRacebook() {
    const isMobile = this.props.isMobile;
    if (this.state.failedToGetUrl) {
      return <div className="login-to-play">Failed to load racing. Please refresh. If that don&apos;t work contact customer support.</div>;
    }
    if (this.props.loggedIn) {
      return (
        <div
          className={this.props.isMobile ? "mobile-racing-wrapper" : "desktop-racing-wrapper"}
          style={{ height: isMobile ? "100vh" : `${this.state.iframeHeight}px` }}
        >
          <iframe
            hidden={this.state.loading}
            id="racing-iframe"
            scrolling={"yes"}
            width={"100%"}
            height={isMobile ? "100%" : `${this.state.iframeHeight}px`}
            className={"racing-iframe"}
            frameBorder={0}
            allowFullScreen={false}
            src={this.state.racingUrl}
            onLoad={() => {
              this.toogleLoadingOff();
            }}
          />
        </div>
      );
    } else {
      return (
        <div
          className={this.props.isMobile ? "mobile-racing-wrapper" : "desktop-racing-wrapper"}
          style={{ height: isMobile ? "100vh" : `${this.state.iframeHeight}px` }}
        >
          <iframe
            hidden={this.state.loading}
            id="racing-iframe"
            scrolling={"yes"}
            width={"100%"}
            height={"100%"}
            className={"racing-iframe"}
            frameBorder={0}
            allowFullScreen={false}
            src={this.state.racingUrl}
            onLoad={() => {
              this.toogleLoadingOff();
            }}
          />
        </div>
      );
    }
  }

  render() {
    const title: string = (this.props.settings && this.props.settings.title) || "";
    const subtitle: string = t("meta.racing.title") || "";
    const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
    const description: string = t("meta.racing.description") || "";
    const keywords: string = t("meta.racing.keywords") || "";
    return (
      <Root>
        <MetaHelmet
          title={fullTitle}
          description={description}
          keywords={keywords}
        />
        <Page>
          {this.state.loading ? (
            <div className="preloader">
              <DefaultPageLoader />
            </div>
          ) : null}
          {this.renderRacebook()}
        </Page>
      </Root>
    );
  }
}

const stateToProps = (app: AppState) => {
  return {
    settings: app.settings.settings ? app.settings.settings : {},
    loggedIn: app.user.status == LoginStatus.LOGGED_IN,
    currency: app.user.activeCurrency,
    isMobile: app.settings.mobile,
  };
};

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
});
const RacingViewConnected = connect(stateToProps, dispatchToProps)(RacingView);

export const RacingViewWrapper = () => {
  const mw = useSelector((app: AppState) => getActiveRacingMaintenance(app));

  if (mw) {
    return <ProductMaintenance mw={mw} />;
  }
  return <RacingViewConnected />;
};
export default RacingViewWrapper;
