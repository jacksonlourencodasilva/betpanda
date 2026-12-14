import React, { lazy, Suspense } from "react";
import Modal from "react-bootstrap/Modal";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName, GlobalPayload } from "../contenful/types";
import GlifeContextWithdraw from "../glife/GlifeContextWithdraw";
import { KycFunctionType, KycStatus, PaymentMethod, Settings, UserInfo } from "../http/protocol";
import "./styles/CashierModal.scss";
import { selectBundle } from "../store/StoreActions";
import { LoginStatus } from "../http/Types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import Deposit from "../onboardingpage/Deposit";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import StorePage from "../storepage/StorePage";
import { fetchUserInfo, setActiveCurrency } from "../user/UserActions";
import BuyCrypto from "./BuyCrypto";
import { MenuCloseButton } from "./navigation/Menu";
import Tabbar from "./navigation/Tabbar";
import TipPlayer from "./TipPlayer";
import ProfileMetamapComponent from "../profilepage/ProfileMetamapComponent";
import { fetchSettings } from "../settings/SettingsActions";
import { CashierSection, DepositState, WithdrawState } from "../payments/PaymentsReducer";
import { fetchProviders } from "../payments/PaymentsActions";
import { PaymentLoading } from "../onboardingpage/PaymentLoading";
import { isKycFunctionRequired } from "../core/kyc/kycUtils";

const Withdraw = lazy(() => import("./Withdraw"));

type AllProps = PropsFromState & PropsFromDispatch;

export class CashierModal extends React.Component<AllProps> {
  componentDidMount(): void {
    window.addEventListener("message", this.handleMessage, false);

    if (!this.props.withdraw?.methods) {
      this.props.fetchProviders?.();
    }
    if (!this.props.isFetching) {
      if (this.props.error === undefined) {
        if (this.props.global == undefined) {
          this.props.fetchContent(ContentModelName.GLOBAL, this.props.lng);
        }
      }
    }

    if (this.props.user === undefined) {
      this.props.hide && this.props.hide();
    }

    if (!this.props.loggedIn) {
      this.props.hide && this.props.hide();
    }

    if (this.props.settings === undefined) {
      this.props.fetchSettings();
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    if (this.props.show !== prevProps.show) {
      if (!this.props.show) {
        this.postEventToPoker();
      }
    }

    const kycOnDepositOrWithdrawalRequired = this.props.settings?.kycOnDepositRequired || this.props.settings?.kycOnWithdrawRequired;
    const fromHiddenToShowing = !prevProps.show && this.props.show;

    if (fromHiddenToShowing && kycOnDepositOrWithdrawalRequired) {
      this.props.fetchUserInfo();
    }
  }

  postEventToPoker = () => {
    const iframe = document.getElementById("poker-iframe") as HTMLIFrameElement;
    if (iframe !== null) {
      iframe.contentWindow?.postMessage({ action: "reloadProfile" }, "*");
    }
  };

  handleMessage = (event: MessageEvent) => {
    if (event.data && event.data.currencyCode) {
      this.props.user &&
        this.props.user.currencies &&
        this.props.user.currencies.filter((cur) => {
          if (event.data.currencyCode == cur.code) {
            setActiveCurrency(event.data.currencyCode);
          }
        });
    }
    if (event.data && event.data.action === "cashierOpenRequested") {
      if (this.props.loggedIn) {
        this.props.showCashier && this.props.showCashier();
      }
    }
  };

  handleGoBack = () => {
    this.props.hide && this.props.hide();
  };

  render() {
    const props = this.props;
    const activeTab = props.activeTab;
    const useStore = props.settings && props.settings.useStoreInsteadOfDeposit;
    const userMustKycVerifyDeposit =
      props.user && isKycFunctionRequired(KycFunctionType.DEPOSIT, props.user.kycFunctions ?? null) && props.user.kycStatus !== KycStatus.VERIFIED;
    const userMustKycVerifyWithdrawal =
      props.user && isKycFunctionRequired(KycFunctionType.WITHDRAW, props.user.kycFunctions ?? null) && props.user.kycStatus !== KycStatus.VERIFIED;
    const matiEnabled = props.settings?.matiEnabled;
    const showKycButton = () => {
      if (activeTab === CashierSection.WITHDRAW && userMustKycVerifyWithdrawal && matiEnabled) {
        return true;
      } else if (activeTab === CashierSection.DEPOSIT && userMustKycVerifyDeposit && matiEnabled) {
        return true;
      }
      return false;
    };

    return (
      <Modal
        size="lg"
        aria-labelledby="contained-modal-title-vcenter"
        show={props.show}
        dialogClassName={this.props.mobile ? "cashier-mobile-modal" : "cashier-modal"}
        onHide={() => props.hide && props.hide()}
      >
        <Modal.Header>
          <div
            className={"menu-close"}
            onClick={() => props.hide?.()}
          >
            <MenuCloseButton />
          </div>
        </Modal.Header>
        <Modal.Body>
          <Tabbar loading={false} />
          <div className="methodContainer">
            <div className={"deposit-wrapper method"}>
              <div className="content-wrapper">
                {activeTab === CashierSection.DEPOSIT && !userMustKycVerifyDeposit && <Deposit />}
                {activeTab === CashierSection.DEPOSIT && useStore && <StorePage />}
                {activeTab === CashierSection.WITHDRAW && !userMustKycVerifyWithdrawal && (
                  <GlifeContextWithdraw>
                    <Suspense fallback={<PaymentLoading />}>
                      <Withdraw />
                    </Suspense>
                  </GlifeContextWithdraw>
                )}
                {activeTab === CashierSection.WITHDRAW && userMustKycVerifyWithdrawal && (
                  <GlifeContextWithdraw>
                    <div className={"alert alert-danger mt-4 mb-1"}>{t("payments.withdrawal-kyc-required")}</div>
                  </GlifeContextWithdraw>
                )}
                {activeTab === CashierSection.DEPOSIT && userMustKycVerifyDeposit && (
                  <div className={"alert alert-danger mt-4 mb-1"}>{t("payments.deposit-kyc-required")}</div>
                )}
                {showKycButton() && (
                  <>
                    <ProfileMetamapComponent />
                    <div className={"addMargin"}></div>
                  </>
                )}
                {activeTab === CashierSection.BUY_CRYPTO && <BuyCrypto />}
                {activeTab === CashierSection.TIP && this.props.settings?.tippingEnabled && (
                  <GlifeContextWithdraw>
                    <TipPlayer onClick={() => props.hide && props.hide()} />
                  </GlifeContextWithdraw>
                )}
              </div>
            </div>
          </div>
        </Modal.Body>
      </Modal>
    );
  }
}

interface PropsFromState {
  show?: boolean;
  useAsStore?: boolean;
  global?: GlobalPayload;
  settings?: Settings;
  selectedBundleId?: number;
  user?: UserInfo;
  loggedIn: boolean;
  activeTab?: CashierSection;
  lng: string;
  isFetching?: boolean;
  error?: Error;
  mobile?: boolean;
  deposit?: DepositState;
}

const mapStateToProps = (state: AppState) => {
  return {
    show: state.payments.cashier.showCashierModal,
    useAsStore: state.payments.deposit.useAsStore,
    global: state.contentful.global,
    error: state.contentful.error,
    isFetching: state.contentful.isFetching,
    settings: state.settings.settings,
    selectedBundleId: state.store.selectedBundleId,
    user: state.user.user,
    loggedIn: LoginStatus.LOGGED_IN === state.user.status,
    activeTab: state.payments.cashier.section,
    lng: getContainer().getSettingsService().getActiveLocale().code,
    mobile: state.settings.mobile,
    deposit: state.payments.deposit,
    withdraw: state.payments.withdraw,
  };
};

interface PropsFromDispatch {
  hide?: () => void;
  fetchContent: typeof fetchContent;
  selectBundle: typeof selectBundle;
  showCashier?: () => void;
  fetchSettings: typeof fetchSettings;
  choosePaymentMethod?: (m: PaymentMethod) => void;
  withdraw?: WithdrawState;
  fetchProviders: typeof fetchProviders;
  fetchUserInfo: typeof fetchUserInfo;
}

const mapDispatchToProps = (dispatch: Dispatch) => ({
  hide: () => dispatch(showCashier(false, CashierSection.NONE)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
  selectBundle: (bundleId?: number) => dispatch(selectBundle(bundleId)),
  showCashier: () => dispatch(showCashier(true)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchProviders: () => dispatch(fetchProviders() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchUserInfo: () => dispatch(fetchUserInfo(false) as any),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(CashierModal as any);
