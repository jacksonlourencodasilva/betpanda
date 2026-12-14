import React from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { hasFiatExchangeAmount, toFiatAmount } from "../../currency/currency-utils";
import { CurrencyDefinition, PaymentMethod, PaymentInput, WithdrawContext } from "../../http/protocol";
import { PriorityType } from "../../http/Types";
import { t } from "../../i18n";
import { WithdrawStateStatus } from "../../payments/PaymentsReducer";
import { initWithdraw } from "../../payments/WithdrawActions";
import { AppState } from "../../RootReducer";
import "../Withdraw.scss";
import { getCurrencyDefinitions, getPreferredFiatExchange } from "../../selectors/settings-selectors";
import CurrencyFormatter from "../../utils/CurrencyFormatter";
import { BrandA } from "../buttons/buttons";
import { paymentOptionLabel } from "./paymentOptionLabel";
import { Big } from "big.js";

interface Props {
  initWithdraw?: () => void;
  recipientAddress?: string;
  amount?: string;
  currency?: string;
  currencies?: Array<CurrencyDefinition>;
  activeMethod?: PaymentMethod;
  withdrawContext: WithdrawContext;
  priority: PriorityType;
  orderCustom?: Record<string, unknown>;
  destinationTag?: string;
  status: WithdrawStateStatus;
  preferredExchangeCurrency: string;
  currencyDefinitions: CurrencyDefinition[];
}

interface State {
  withdrawalConfirmed: boolean;
}

export class ConfirmWithdraw extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);

    this.state = { withdrawalConfirmed: false };
  }

  toggleWithdrawConfirmed() {
    this.setState({
      withdrawalConfirmed: !this.state.withdrawalConfirmed,
    });
  }

  /** The chosen option as the selection step named it: the provider's name for it, else its translation. */
  optionLabel(input: PaymentInput): string {
    const value = this.props.orderCustom?.[input.name ?? ""] as string;
    return paymentOptionLabel(input, value, this.props.withdrawContext?.providerProperties);
  }

  getCurrency() {
    const currency =
      this.props.currencies &&
      this.props.currencies.find((currencyDef: CurrencyDefinition) => {
        if (this.props && this.props.currency && currencyDef.code == this.props.currency) {
          return true;
        }
      });
    return currency;
  }

  balanceToFiatAmount() {
    return toFiatAmount(
      this.getCurrency()?.code || "EUR",
      parseFloat(this.props.amount || "0"),
      this.props.preferredExchangeCurrency,
      this.props.currencyDefinitions,
    );
  }

  render() {
    const wc = this.props.withdrawContext;
    const inputs = wc?.inputs ?? wc?.customContext?.input ?? undefined;

    return (
      <div className={"confirm-withdraw-container"}>
        <div className={"withdraw-summary"}>
          <div className={"payout"}>
            {this.props.orderCustom &&
              inputs &&
              inputs.map((i: PaymentInput) => (
                <div
                  className={"amountContainer"}
                  key={"amountContainer-" + i.name}
                >
                  <span className={"amountLabel"}>{t(`payment.form.${i.name}.confirm-label`)}</span>
                  <div className="amount-box">
                    {i.type == "SELECT" && <span className={"amount"}>{this.optionLabel(i)}</span>}
                    {i.type != "SELECT" && <span className={"amount"}>{this.props.orderCustom?.[i.name || ""] as string}</span>}
                  </div>
                </div>
              ))}
            {(!inputs || inputs.length == 0) && (
              <>
                {/* ------ */}
                <div className={"amountContainer"}>
                  <span className={"amountLabel"}>{t("withdrawPage.withdrawCurrency")}</span>
                  <div className="amount-box">
                    <CurrencyIcon currency={this.getCurrency()?.code || ""} />
                    <span className={"amount"}>{this.getCurrency()?.code || ""}</span>
                  </div>
                </div>
                {/* ------ */}
                {this.props.activeMethod?.displayName && (
                  <div className={"amountContainer"}>
                    <span className={"amountLabel"}>{t("withdrawPage.withdrawMethod")}</span>
                    <div className="amount-box">
                      <CurrencyIcon currency={this.getCurrency()?.code || ""} />
                      <span className={"amount"}>{this.props.activeMethod?.displayName || ""}</span>
                    </div>
                  </div>
                )}
                {/* ------ */}
                {wc?.cryptoContext?.networkName && (
                  <div className={"amountContainer"}>
                    <span className={"amountLabel"}>{t("withdrawPage.withdrawNetwork")}</span>
                    <div className="amount-box">
                      <span className={"amount"}>{wc?.cryptoContext?.networkName || ""}</span>
                    </div>
                  </div>
                )}
                {/* ------ */}
                {this.props.recipientAddress && (
                  <div className={"amountContainer"}>
                    <span className={"amountLabel"}>{t("payments.account")}</span>
                    <div className="amount-box">
                      <span className={"amount"}>{this.props.recipientAddress || ""}</span>
                    </div>
                  </div>
                )}
                {/* ------ */}
                {this.props.destinationTag && this.props.destinationTag.length > 0 && (
                  <div className={"amountContainer"}>
                    <span className={"amountLabel"}>{t("payments.destination-tag")}</span>
                    <div className="amount-box">
                      <span className={"amount"}>{this.props.destinationTag || ""}</span>
                    </div>
                  </div>
                )}
                {/* ------ */}
                {this.props.priority && (
                  <div className={"amountContainer"}>
                    <span className={"amountLabel"}>{t("withdraw.networkPriority")}</span>
                    <div className="amount-box">
                      <span className={"amount"}>
                        {t("withdraw." + this.props.priority, {
                          fee: CurrencyFormatter.formatWithSymbol(this.getCurrency(), wc?.cryptoContext?.fees?.priority?.[this.props.priority]),
                        })}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className={"amountContainer"}>
              <div className="amount-fiat-box">
                <span className={"amountLabel"}>{t("withdrawPage.verifyPhaseText1")}</span>
                {this.getCurrency()?.code &&
                  hasFiatExchangeAmount(this.getCurrency()?.code || "", this.props.preferredExchangeCurrency, this.props.currencyDefinitions) && (
                    <span className={"amountFiatLabel"}>{this.balanceToFiatAmount()}</span>
                  )}
              </div>
              <div>
                <div className="amount-box">
                  <CurrencyIcon currency={this.getCurrency()?.code || ""} />
                  <span className={"amount"}>{this.props.amount && CurrencyFormatter.formatWithSymbol(this.getCurrency(), new Big(this.props.amount))}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={"summaryContainer checkbox"}>
          {this.state.withdrawalConfirmed && (
            <span
              onClick={() => this.toggleWithdrawConfirmed()}
              className="material-icons"
            >
              check_box
            </span>
          )}
          {!this.state.withdrawalConfirmed && (
            <span
              onClick={() => this.toggleWithdrawConfirmed()}
              className="material-icons"
            >
              check_box_outline_blank
            </span>
          )}
          <span
            className={"summary-text"}
            onClick={() => this.toggleWithdrawConfirmed()}
          >
            {t("withdrawPage.verifyPhaseText3")}
          </span>
        </div>
        <div className="withdraw-summery-button-container">
          <BrandA
            className={"btn btn-cta"}
            onClick={() => this.props.initWithdraw && this.props.initWithdraw()}
            disabled={!this.state.withdrawalConfirmed || this.props.status === WithdrawStateStatus.WITHDRAW_INITIATED}
          >
            {t("withdrawPage.withdrawRequestAction")}
          </BrandA>
        </div>
      </div>
    );
  }
}
const mapStateToProps = (app: AppState) => {
  return {
    withdraw: app.payments.withdraw,
    status: app.payments.withdraw.status,
    activeMethod: app.payments.withdraw.activeMethod,
    currency: app.payments.withdraw.activeCurrency,
    amount: app.payments.withdraw.amount,
    recipientAddress: app.payments.withdraw.recipientAddress,
    destinationTag: app.payments.withdraw.destinationTag,
    notesTag: app.payments.withdraw.notesTag,
    currencies: app.user.user != undefined ? app.user.user.currencies : undefined,
    withdrawContext: app.payments.withdraw.withdrawContext,
    priority: app.payments.withdraw.priority,
    orderCustom: app.payments.withdraw.orderCustom,
    preferredExchangeCurrency: getPreferredFiatExchange(app),
    currencyDefinitions: getCurrencyDefinitions(app),
  };
};
const mapDispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initWithdraw: () => dispatch(initWithdraw() as any),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(ConfirmWithdraw as any);

const CurrencyIcon = ({ currency }: { currency: string }) => {
  return (
    <div className={"currency-icon-container"}>
      <i className={"currency-icon currency-icon-" + currency.toLocaleLowerCase()}></i>
    </div>
  );
};
