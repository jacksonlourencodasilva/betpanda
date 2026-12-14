import React from "react";
import type { ReactNode } from "react";
import { connect } from "react-redux";
import { RouteComponentProps, withRouter } from "react-router-dom";
import { Dispatch } from "redux";
import { CurrencyDefinition, PaymentMethod, UserInfo } from "../../http/protocol";
import { LoginStatus, Status } from "../../http/Types";
import { t } from "../../i18n";
import Loader from "../../layout/Loader";
import { initDeposit, showCashier, updateDepositPhase } from "../../payments/DepositActions";
import { DepositPhase, DepositState, PaymentStateStatus, WithdrawPhase, WithdrawState } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import CloseIcon from "../../utils/closeIcon";
import { BrandA } from "../buttons/buttons";
import ChooseAddress from "../withdraw/ChooseAddress";
import ChooseAmount from "../withdraw/ChooseAmount";
import ConfirmWithdraw from "../withdraw/ConfirmWithdraw";
import WithdrawResponseView from "../withdraw/WithdrawResponseView";
import CryptoDeposit from "./sharedcomponents/CryptoDeposit";

type AllProps = PropsFromState & PropsFromDispatch & OtherProps;

export class CoinpaymentsPaymentComponent extends React.Component<AllProps> {
  constructor(props: AllProps) {
    super(props);
  }

  componentDidMount() {
    this.props.updatePhase && this.props.updatePhase(DepositPhase.PROVIDER_CONTENT);
    if (this.props.type == "deposit") {
      this.props.initDeposit && this.props.initDeposit();
    }
  }

  componentDidUpdate(prevProps: Readonly<AllProps>) {
    if (prevProps.code !== this.props.code) {
      if (this.props.type == "deposit") {
        this.props.initDeposit && this.props.initDeposit();
      }
    }
  }

  renderWithdraw() {
    const withdraw = this.props.withdraw != undefined ? this.props.withdraw : {};
    const phase = withdraw && withdraw.phase;
    return (
      <div className="withdraw-title">
        {phase == WithdrawPhase.CHOOSE_ADDRESS && withdraw && withdraw.activeMethod && <ChooseAddress code={this.props.code} />}
        {phase == WithdrawPhase.CHOOSE_AMOUNT && (
          <ChooseAmount
            inputMode="decimal"
            showNetworkWarning
          />
        )}
        {phase == WithdrawPhase.CONFIRM_WITHDRAW && <ConfirmWithdraw />}
        {phase == WithdrawPhase.WITHDRAW_RESPONSE && withdraw && this.props.handleClickOk && <WithdrawResponseView onClick={this.props.handleClickOk} />}
        {phase === WithdrawPhase.REQUEST_DENIED && (
          <div className="requestDenied">
            <CloseIcon
              className={`invalid-icon`}
              animate={true}
            />
            <span>{t(`withdraw.requestDenied-reason.${withdraw.withdrawResponse?.result ?? "ERROR"}`)}</span>
          </div>
        )}
        {phase === WithdrawPhase.ERROR && (
          <div className="requestDenied">
            <CloseIcon
              className={`invalid-icon`}
              animate={true}
            />
            <span>{t("withdraw.withdrawError")}</span>
          </div>
        )}
      </div>
    );
  }

  renderDeposit() {
    if (this.props.deposit.status == PaymentStateStatus.DEPOSIT_INITIATED) {
      return (
        <div className={"deposit-content"}>
          <Loader />
        </div>
      );
    }
    const dialog = this.props.deposit.depositDialog;
    const currencyCode = this.props.activeCurrency || "";
    let decimals = 0;
    if (this.props.user && this.props.user.currencies) {
      this.props.user.currencies.forEach((cd: CurrencyDefinition) => {
        if (cd.fractionalDigits && dialog && dialog.payment && cd.code == dialog.payment.currency) {
          decimals = cd.fractionalDigits;
        }
      });
    }
    return (
      <div className="deposit-content">
        {dialog && dialog.payment && dialog.customContext && (
          <CryptoDeposit
            address={dialog.customContext.address}
            customContext={dialog.customContext}
            currencyCode={currencyCode}
            decimals={decimals}
            code={this.props.code}
            generateNew={this.props.activeMethod?.canReuseAddress}
            warningText={t("payments.maxDecimalsWarning")}
            minDeposit={this.props.deposit.depositContext?.minDeposit}
            depositCurrency={dialog.payment?.currency}
          />
        )}
        {this.props.handleClickStartPlaying && (
          <BrandA
            className={"btn btn-cta full-width large"}
            onClick={this.props.handleClickStartPlaying}
          >
            {t("global.startPlaying")}
          </BrandA>
        )}
      </div>
    );
  }

  render(): ReactNode | ReactNode[] {
    if (this.props.type == "withdraw") {
      return this.renderWithdraw();
    }
    if (this.props.type == "deposit") {
      return this.renderDeposit();
    }
  }
}

interface OtherProps extends RouteComponentProps {
  type: string;
  withdraw?: WithdrawState;
  handleClickOk?: () => void;
  handleClickStartPlaying?: () => void;
  code?: string;
}

interface PropsFromState {
  deposit: DepositState;
  user?: UserInfo;
  activeCurrency?: string;
  activeMethod?: PaymentMethod;
}

interface PropsFromDispatch {
  updatePhase: typeof updateDepositPhase;
  initDeposit: typeof initDeposit;
}

const mapStateToProps = ({ payments, contentful, settings, user }: AppState) => {
  let status = false;
  if (user.registration && user.registration.status) {
    if (user.registration.status == Status.SUCCESS) {
      status = true;
    }
  }
  return {
    deposit: payments.deposit,
    onboardingpage: contentful.onboardingpage,
    settings: settings.settings,
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    registrationStatus: status,
    user: user.user,
    show: payments.cashier.showCashierModal,
    activeCurrency: user.activeCurrency,
    activeMethod: payments.deposit.activeMethod,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initDeposit: () => dispatch(initDeposit() as any),
  hide: () => dispatch(showCashier(false)),
  updatePhase: (phase: DepositPhase) => dispatch(updateDepositPhase(phase)),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(withRouter<AllProps, any>(CoinpaymentsPaymentComponent));
