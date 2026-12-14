import _PaymentIQCashier, { Environment, IPiqCashierConfig } from "paymentiq-cashier-bootstrapper";
import React from "react";
import type { ReactNode } from "react";
import { connect } from "react-redux";
import { Redirect } from "react-router";
import { Dispatch } from "redux";
import { PaymentDialog, RequestWithdrawResponse, Settings } from "../../http/protocol";
import { t } from "../../i18n";
import { DepositPhase, DepositState, WithdrawPhase, WithdrawState } from "../../payments/PaymentsReducer";
import { initWithdraw } from "../../payments/WithdrawActions";
import getLoggedInRedirect from "../../utils/LoggedInRedirect";
import DepositChooseAmount from "../deposit/ChooseAmount";
import WithdrawChooseAmount from "../withdraw/ChooseAmount";

interface Props {
  userUid: string;
  type: string;
  withdraw?: WithdrawState;
  deposit?: DepositState;
  dialog?: PaymentDialog;
  settings?: Settings;
  initWithdraw?: typeof initWithdraw;
}

interface State {
  startPlaying: boolean;
}

type AllProps = Props;

class PIQDepositCashier extends React.Component<{ dialog: PaymentDialog; deposit: DepositState }> {
  componentDidMount() {
    const order = this.props.dialog?.payment?.order;
    const pp = this.props.deposit.depositContext?.providerProperties;
    const merchantId = pp?.["merchantId"];
    const env = pp?.["environment"] as Environment;

    const piqCfg: IPiqCashierConfig = {
      merchantId: merchantId ?? "",
      mode: "gambling",
      userId: order?.customerInfo?.userUid ?? "",
      sessionId: order?.uid ?? "",
      environment: env,
      method: "deposit",
      amount: order?.amount ?? "",
      showAmount: false,
      defaultLoader: true,
      attributes: {
        uid: order?.uid ?? "",
      },
    };

    new _PaymentIQCashier("#paymentiq-cashier", piqCfg);
  }

  render = () => <div id="paymentiq-cashier" />;
}

class PIQWithdrawCashier extends React.Component<{ withdrawResp: RequestWithdrawResponse; userUid: string; amount: string; withdraw: WithdrawState }> {
  componentDidMount() {
    const pp = this.props.withdraw.withdrawContext?.providerProperties;
    const merchantId = pp?.["merchantId"];
    const env = pp?.["environment"] as Environment;

    const piqCfg: IPiqCashierConfig = {
      merchantId: merchantId ?? "",
      mode: "gambling",
      userId: this.props.userUid,
      sessionId: this.props.withdrawResp.paymentUid ?? "",
      environment: env,
      method: "withdrawal",
      amount: this.props.amount ?? "",
      showAmount: false,
      defaultLoader: true,
      attributes: {
        uid: this.props.withdrawResp.paymentUid ?? "",
      },
    };

    new _PaymentIQCashier("#paymentiq-cashier", piqCfg);
  }

  render = () => <div id="paymentiq-cashier" />;
}

class PaymentIQPaymentComponent extends React.Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);

    this.state = { startPlaying: false };
  }

  componentDidUpdate(prevProps: AllProps) {
    if (!prevProps.withdraw || !this.props.withdraw) {
      return;
    }

    if (prevProps.withdraw?.phase != WithdrawPhase.CONFIRM_WITHDRAW && this.props.withdraw?.phase == WithdrawPhase.CONFIRM_WITHDRAW) {
      this.props.initWithdraw?.();
    }
  }

  renderWithdraw() {
    const phase = this.props.withdraw?.phase;
    const resp = this.props.withdraw?.withdrawResponse;

    return (
      <div className="withdraw-title">
        {/* {phase == WithdrawPhase.CHOOSE_PROVIDER && (
                    <ChooseAddress />
                )} */}
        {(phase === WithdrawPhase.CHOOSE_AMOUNT || phase === WithdrawPhase.CHOOSE_PROVIDER) && <WithdrawChooseAmount inputMode="decimal" />}

        {/* {phase === WithdrawPhase.CONFIRM_WITHDRAW  && (
                    <ConfirmWithdraw />
                )} */}

        {phase === WithdrawPhase.WITHDRAW_RESPONSE && (
          <PIQWithdrawCashier
            withdrawResp={resp ?? {}}
            userUid={this.props.userUid}
            amount={this.props.withdraw?.amount ?? ""}
            withdraw={this.props.withdraw ?? {}}
          />
        )}

        {phase === WithdrawPhase.REQUEST_DENIED && (
          <div className="requestDenied">
            <span>{t(`withdraw.requestDenied-reason.${this.props.withdraw?.withdrawResponse?.result ?? "ERROR"}`)}</span>
          </div>
        )}
        {phase === WithdrawPhase.ERROR && (
          <div className="requestDenied">
            <span>{t("withdraw.withdrawError")}</span>
          </div>
        )}
      </div>
    );
  }

  renderDeposit() {
    const phase = this.props.deposit && this.props.deposit.phase;
    const dialog = this.props.dialog;
    return (
      <div>
        {phase === DepositPhase.CHOOSE_AMOUNT && <DepositChooseAmount inputMode="decimal" />}
        {phase === DepositPhase.PROVIDER_CONTENT && dialog && this.props.deposit && (
          <div>
            <PIQDepositCashier
              dialog={dialog}
              deposit={this.props.deposit ?? {}}
            />
          </div>
        )}
      </div>
    );
  }

  render(): ReactNode | ReactNode[] {
    if (this.state.startPlaying && this.props.settings) {
      return <Redirect to={getLoggedInRedirect(this.props.settings)} />;
    }

    if (this.props.type == "withdraw") {
      return this.renderWithdraw();
    }
    if (this.props.type == "deposit") {
      return this.renderDeposit();
    }
  }
}

const mapDispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initWithdraw: () => dispatch(initWithdraw() as any),
});

export default connect(null, mapDispatchToProps)(PaymentIQPaymentComponent) as React.ComponentType<Props>;
