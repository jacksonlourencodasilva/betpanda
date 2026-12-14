import React from "react";
import type { ReactNode } from "react";
import { Redirect } from "react-router";
import { PaymentDialog, Settings } from "../../http/protocol";
import { t } from "../../i18n";
import { DepositPhase, DepositState, WithdrawPhase, WithdrawState } from "../../payments/PaymentsReducer";
import getLoggedInRedirect from "../../utils/LoggedInRedirect";
import { BrandA } from "../buttons/buttons";
import DepositChooseAmount from "../deposit/ChooseAmount";
import { OpenInNewWindow } from "../deposit/OpenInNewWindow";
import ChooseAddress from "../withdraw/ChooseAddress";
import WithdrawChooseAmount from "../withdraw/ChooseAmount";
import ConfirmWithdraw from "../withdraw/ConfirmWithdraw";
import WithdrawResponseView from "../withdraw/WithdrawResponseView";

interface Props {
  type: string;
  withdraw?: WithdrawState;
  handleClickOk?: () => void;
  handleClickStartPlaying?: () => void;
  deposit?: DepositState;
  dialog?: PaymentDialog;
  settings?: Settings;
}

interface State {
  startPlaying: boolean;
}

type AllProps = Props;

export class TestPaymentComponent extends React.Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);

    this.state = { startPlaying: false };
  }

  renderWithdraw() {
    const withdraw = this.props.withdraw != undefined ? this.props.withdraw : {};
    const phase = withdraw && withdraw.phase;
    return (
      <div className="withdraw-title">
        {phase == WithdrawPhase.CHOOSE_PROVIDER && <ChooseAddress />}
        {phase == WithdrawPhase.CHOOSE_AMOUNT && <WithdrawChooseAmount inputMode="decimal" />}
        {phase == WithdrawPhase.CONFIRM_WITHDRAW && <ConfirmWithdraw />}
        {phase == WithdrawPhase.WITHDRAW_RESPONSE && withdraw && this.props.handleClickOk && <WithdrawResponseView onClick={this.props.handleClickOk} />}
        {phase === WithdrawPhase.REQUEST_DENIED && (
          <div className="requestDenied">
            <span>{t(`withdraw.requestDenied-reason.${withdraw.withdrawResponse?.result ?? "ERROR"}`)}</span>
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
        {phase === DepositPhase.PROVIDER_CONTENT && (
          <div>
            {dialog && dialog.iframeUrl && !dialog.openInNewWindow && (
              <iframe
                className={""}
                frameBorder={0}
                src={dialog.iframeUrl}
                width={"100%"}
                height={"250px !important"}
              />
            )}
            {dialog && dialog.iframeUrl && dialog.openInNewWindow && <OpenInNewWindow url={dialog.iframeUrl} />}
            {!dialog?.openInNewWindow && this.props.handleClickStartPlaying && (
              <BrandA
                className={"btn btn-cta full-width large"}
                onClick={this.props.handleClickStartPlaying}
              >
                {t("global.startPlaying")}
              </BrandA>
            )}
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
