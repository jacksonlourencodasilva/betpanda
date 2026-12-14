import React from "react";
import { AppMode, LaunchUrl } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import "./styles/PlayPoker.scss";
import { Redirect, RouteComponentProps, withRouter } from "react-router";
import { toggleShowPoker } from "../navigation/NavigationActions";
import { ProductMaintenance } from "../ProductMaintenance";
import { AppState, useAppSelector } from "../RootReducer";
import { fetchBalance } from "../user/UserActions";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { isMobile } from "react-device-detect";
import { openFreshChat } from "../ui/FreshChatWidget";
import { Modal } from "react-bootstrap";
import { BrandA } from "../ui/buttons/buttons";
import { getActivePokerMaintenance } from "../selectors/settings-selectors";
import { useFeatureFlag, useFeatureFlagsSettled, FeatureFlags } from "../core/feature-flags/FeatureFlagContext";
import { WidgetSlot } from "../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../core/ui/organisms/Widget/widgetSlotIds";
import { DefaultPageLoader } from "../DefaultPageLoader";
import KycBlockedModal from "../core/kyc/KycBlockedModal";
import { consumePokerLaunchQuery } from "./pokerLaunchQuery";
import Root from "../layout/Root";
import { isActiveCurrencyResolved, isUserInfoLoaded } from "../selectors/user-selectors";

interface Props extends RouteComponentProps {
  loggedIn?: boolean;
  activeCurrency?: string;
  currencyResolved?: boolean;
  fetchBalance?: typeof fetchBalance;
  appMode?: AppMode;
  startPokerOnOpen?: boolean;
  toggleShowPoker: typeof toggleShowPoker;
}
interface State {
  pokerClientUrl?: string;
  pokerClientLoaded?: boolean;
  pokerLoginFailed?: boolean;
  forcedLogout?: boolean;
  failedToReconnect?: boolean;
  loading: boolean;
  progress: number;
  showBlockedByBonus?: boolean;
  showBlockedByKyc?: boolean;
}
export class PlayPoker extends React.Component<Props, State> {
  listener!: (event: MessageEvent) => void;
  private launchStarted = false;
  private loggedInOnThisPage = false;
  constructor(props: Props) {
    super(props);
    this.state = {
      showBlockedByBonus: false,
      showBlockedByKyc: false,
      pokerClientLoaded: false,
      pokerLoginFailed: false,
      forcedLogout: false,
      failedToReconnect: false,
      loading: true,
      progress: 0,
    };
  }

  componentDidMount(): void {
    this.listener = (e: MessageEvent) => {
      if (e.data.action == "logout") {
        this.goBackToPoker();
      } else if (e.data.action == "login" && e.data.success == false) {
        this.setState({ pokerLoginFailed: true });
      } else if (e.data.action == "loadingProgress") {
        this.setState({ pokerClientLoaded: true });
      } else if (e.data.action == "supportRequested") {
        openFreshChat();
      } else if (e.data.action == "resize_frame" && !e.data.isOpen) {
        if (window.fcWidget) {
          window.fcWidget.hide();
        }
      } else if (e.data.action == "connectionStatus") {
        if (e.data.status == "forcedLogout") {
          this.setState({ forcedLogout: true });
        } else if (e.data.status == "disconnectedClientInactivity") {
          this.setState({ forcedLogout: true });
        } else if (e.data.status == "fail") {
          this.setState({ failedToReconnect: true });
        }
      }
      if (e.data.progress) {
        this.setState({ progress: e.data.progress });
      }
      if (e.data.id == "lobby" || e.data.id == "mobile-home") {
        //timeout added to avoid flicker from cubeia poker loader.
        setTimeout(() => {
          this.setState({ loading: false });
        }, 100);
      }
    };
    window.addEventListener("message", this.listener, false);

    if (window.fcWidget) {
      window.fcWidget.hide();
    }
    this.launchIfReady(false);
  }
  private launchIfReady(loggedInOnThisPage: boolean): void {
    if (this.launchStarted) {
      return;
    }
    if (this.props.loggedIn != true) {
      return;
    }
    // Why the launch waits on this: see isActiveCurrencyResolved.
    if (this.props.currencyResolved != true) {
      return;
    }
    this.startLaunch(loggedInOnThisPage);
  }

  private startLaunch(loggedInOnThisPage: boolean): void {
    this.launchStarted = true;
    getContainer()
      .getPokerService()
      .getGameLaunchUrl(this.props.activeCurrency)
      .then((r: LaunchUrl) => {
        // Launch blocked by pending KYC: no session was minted and url is null.
        // Show the verify-to-continue modal instead of loading the poker iframe.
        if (r.blockedDueToKyc) {
          this.setState({ showBlockedByKyc: true });
          return;
        }
        const baseUrl = r.url;
        if (!baseUrl) {
          return;
        }
        const url = loggedInOnThisPage && this.props.appMode != AppMode.NONE ? baseUrl + "?embedded=true" : baseUrl;
        this.setState({ pokerClientUrl: consumePokerLaunchQuery(url), showBlockedByBonus: r.blockedDueToActiveBonus });
      })
      .catch(() => {
        // launchStarted stays set: componentDidUpdate re-runs on the resulting render, so
        // clearing it here would spin the failing request instead of surfacing the error.
        this.setState({ pokerLoginFailed: true });
      });
  }
  componentDidUpdate(prevProps: Readonly<Props>): void {
    if (this.props.loggedIn == true && prevProps.loggedIn != true) {
      this.loggedInOnThisPage = true;
    }
    this.launchIfReady(this.loggedInOnThisPage);
  }

  componentWillUnmount(): void {
    if (this.listener) {
      window.removeEventListener("message", this.listener);
    }
    if (!isMobile && window.fcWidget) {
      window.fcWidget.show();
    }

    //Fetch balance
    setTimeout(() => {
      this.props.fetchBalance && this.props.fetchBalance();
    }, 2000);
  }

  goBackToPoker() {
    if (this.props.startPokerOnOpen) {
      this.props.history.push("/");
    } else {
      this.props.history.push("/poker");
    }
  }

  render() {
    const loggedIn = this.props.loggedIn;
    if (!loggedIn) {
      return <Redirect to={"/poker"} />;
    }

    if (this.state.pokerLoginFailed == true || this.state.failedToReconnect == true || this.state.forcedLogout == true) {
      let message = "poker.login-failed";
      if (this.state.forcedLogout == true) {
        message = "poker.logged-out";
      } else if (this.state.failedToReconnect == true) {
        message = "poker.failed-to-reconnect";
      }
      return (
        <React.Fragment>
          <div className="poker-error-container">
            <div className={"alert alert-warning"}>{t(message)}</div>
            <a
              className={"btn btn-primary"}
              onClick={() => {
                this.props.startPokerOnOpen ? this.props.history.push("/") : this.goBackToPoker();
              }}
            >
              {t("poker.back-to-lobby")}
            </a>
          </div>
        </React.Fragment>
      );
    }

    if (this.state.showBlockedByKyc) {
      return <KycBlockedModal onClose={() => this.setState({ showBlockedByKyc: false })} />;
    }

    return (
      <>
        {this.state.showBlockedByBonus && (
          <Modal
            show={this.state.showBlockedByBonus}
            onHide={() => this.setState({ showBlockedByBonus: false })}
          >
            <Modal.Header closeButton={true}>
              <h4>{t("bonus.poker-blocked-title")}</h4>
            </Modal.Header>
            <Modal.Body>
              <div className={"alert alert-warning"}>{t("bonus.poker-blocked")}</div>
            </Modal.Body>
            <Modal.Footer>
              <BrandA
                className={"btn btn-primary small"}
                onClick={() => this.setState({ showBlockedByBonus: false })}
              >
                {t("rewards.claim-dialog.close")}
              </BrandA>
            </Modal.Footer>
          </Modal>
        )}
        {this.state.loading && (
          <div className="preloader">
            <DefaultPageLoader />
          </div>
        )}
        <iframe
          id="poker-iframe"
          data-testid="poker-iframe"
          className="poker-iframe"
          frameBorder={0}
          allowFullScreen={true}
          src={this.state.pokerClientUrl}
          allow="clipboard-write"
        ></iframe>
      </>
    );
  }
}
const mapStateToProps = (app: AppState) => {
  return {
    appMode: app.user.appMode,
    loggedIn: app.user.status == LoginStatus.LOGGED_IN,
    activeCurrency: app.user.activeCurrency,
    currencyResolved: isActiveCurrencyResolved(app),
    startPokerOnOpen: app.settings.settings?.startPokerOnOpen,
  };
};

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchBalance: () => dispatch(fetchBalance() as any),
  toggleShowPoker: (show: boolean) => dispatch(toggleShowPoker(show)),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PlayPokerViewConnected = connect(mapStateToProps, dispatchToProps)(withRouter(PlayPoker as any) as any);

export const PokerViewWrapper = () => {
  const maintenanceWindow = useAppSelector(getActivePokerMaintenance);
  const isPokerWebComponent = useFeatureFlag(FeatureFlags.POKER_WEB_COMPONENT);
  const userInfoLoaded = useAppSelector(isUserInfoLoaded);
  const flagsSettled = useFeatureFlagsSettled();

  if (maintenanceWindow) {
    return <ProductMaintenance mw={maintenanceWindow} />;
  }

  // On a hard reload the session is still being restored, so the iframe view would read the player as
  // logged out and redirect to /poker. Once the player is known the per-user flag is re-evaluated; until
  // then it still holds the anonymous value, and mounting the iframe view would start a launch.
  if (!userInfoLoaded || !flagsSettled) {
    return <DefaultPageLoader />;
  }

  if (isPokerWebComponent) {
    return (
      <Root className="poker-play">
        <WidgetSlot
          slotId={WIDGET_SLOT_IDS.POKER__PLAY}
          notifyWidgetsOnMount
        />
      </Root>
    );
  }

  return (
    <Root className="poker-play">
      <PlayPokerViewConnected />
    </Root>
  );
};
export default PokerViewWrapper;
