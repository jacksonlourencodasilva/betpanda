import React, { useEffect } from "react";
import { connect, useDispatch, useSelector } from "react-redux";
import { Dispatch } from "redux";
import { PaymentInput, PaymentInputType, PaymentMethod, UserInfo, WithdrawContext } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import TextField from "../../layout/TextField";
import Title from "../../layout/Title";
import { AddressValidationResultCode, toCanonicalSymbol, validateCryptoAddress } from "../../payments/CryptoAddressValidator";
import {
  setWithdrawAmount,
  updateDestinationTag,
  updateNotesTag,
  updateOrderCustom,
  updateWithdrawAddress,
  updateWithdrawAmount,
} from "../../payments/WithdrawActions";
import { AppState } from "../../RootReducer";
import "./../Withdraw.scss";
import { SelectInput } from "../../user/ui/form";
import { usePrevious } from "../../user/ui/utils";
import { BrandA } from "../buttons/buttons";
import { paymentOptionLabel } from "./paymentOptionLabel";
import PhoneInput from "react-phone-input-2";

const inputRegExp = /[<>;"'/\\|]/;

interface Props {
  updateAddress?: (recipientAddress: string) => void;
  updateDestinationTag?: (destinationTag: string) => void;
  updateNotesTag?: (notesTag: string) => void;
  setWithdrawAmount?: () => void;
  recipientAddress?: string;
  currency?: string;
  paymentMethod?: PaymentMethod;
  updateAmount: typeof updateWithdrawAmount;
  user?: UserInfo;
  code?: string;
  context?: WithdrawContext;
  orderCustom?: Record<string, unknown>;
  destinationTag?: string;
}

interface State {
  showCurrency: boolean;
  isCrypto: boolean;
  storedRecipientAddress: string;
  storedDestinationTag?: string;
  storedNotesTag?: string;
  validAddress: boolean;
  validDestinationTag?: boolean;
  errorMessage: string;
  destinationTagErrorMessage?: string;
}

export class ChooseAddress extends React.Component<Props, State> {
  addressEntered = false;

  constructor(props: Props) {
    super(props);
    this.state = {
      showCurrency: false,
      isCrypto: false,
      storedRecipientAddress: "",
      validAddress: false,
      validDestinationTag: false,
      errorMessage: "",
    };
  }

  handleClickChangeCurrency = () => {
    this.setState({ showCurrency: !this.state.showCurrency });
  };

  checkIfCrypto() {
    if (this.props.context?.cryptoContext?.network) {
      this.setState({ isCrypto: true });
    }
    const currencies = this.props.user && this.props.user.currencies;
    const activeCurrency = this.props.currency;

    if (currencies) {
      currencies.forEach((currency) => {
        if (currency.code == activeCurrency) {
          if (currency.cryptoCurrency) {
            this.setState({ isCrypto: true });
          }
        }
      });
    }
  }

  getStoredRecipientAddress() {
    const key = `${this.props.paymentMethod && this.props.paymentMethod.code}-${this.props.currency}-withdrawAddress`;
    getContainer()
      .getUserService()
      .getUserSettings(key)
      .then((data) => {
        let address = data;
        if (data && data.length > 0 && data.indexOf(":") != -1) {
          const parts = data.split(":");
          address = parts[0];
          const tag = parts[1];
          this.props.updateDestinationTag?.(tag);
          this.setState({ storedDestinationTag: tag });
        }
        this.props.updateAddress && this.props.updateAddress(address);
        this.setState({ storedRecipientAddress: address });
      });
  }

  componentDidMount(): void {
    if (this.props.paymentMethod && this.props.paymentMethod.code == "COINPAYMENTS") {
      this.setState({ isCrypto: true });
    } else {
      this.checkIfCrypto();
    }
    this.getStoredRecipientAddress();

    this.props.updateAmount && this.props.updateAmount("");
  }

  componentDidUpdate(prevProps: Readonly<Props>, prevState: Readonly<State>) {
    if (this.state.storedRecipientAddress !== prevState.storedRecipientAddress) {
      this.validateAddress();
    }
    if (this.state.storedDestinationTag != prevState.storedDestinationTag) {
      this.validateDestinationTag();
    }
    if (prevProps.code !== this.props.code) {
      this.getStoredRecipientAddress();
    }
    if (this.props.destinationTag != prevProps.destinationTag) {
      this.validateDestinationTag();
    }
    if (this.props.recipientAddress !== prevProps.recipientAddress) {
      this.validateAddress();
    }
  }
  validateDestinationTag() {
    if (this.hasDestinationTag()) {
      if (this.props.destinationTag && this.props.destinationTag.length > 0 && "" + parseInt(this.props.destinationTag) == this.props.destinationTag) {
        this.setState({ validDestinationTag: true, destinationTagErrorMessage: undefined });
      } else {
        const empty = !this.props.destinationTag || this.props.destinationTag.length == 0;
        this.setState({ validDestinationTag: false, destinationTagErrorMessage: empty ? undefined : t("payments.invalid-destination-tag") });
      }
    } else {
      this.setState({ validDestinationTag: true });
    }
  }
  validateAddress() {
    if (this.props.recipientAddress && this.props.recipientAddress.length > 0) {
      const currency = this.props.context?.cryptoContext?.network ?? this.props.currency;
      if (this.state.isCrypto && this.props.paymentMethod) {
        const lightning = this.props.paymentMethod.code === "BTC_LIGHTNING";

        const validation = validateCryptoAddress(this.props.recipientAddress, currency ?? "", true, lightning);

        if (validation.result === AddressValidationResultCode.VALID) {
          this.setState({ validAddress: true, errorMessage: "" });
        } else if (lightning) {
          this.setState({ validAddress: false, errorMessage: t("payments.invalid-crypto-btc-lightning-invoice") });
        } else if (validation.result === AddressValidationResultCode.WRONG_CURRENCY) {
          this.setState({
            validAddress: false,
            errorMessage: t("payments.invalid-crypto-address-guess", {
              code: toCanonicalSymbol(currency ?? "").toUpperCase(),
              guessed: validation.guessedCurrencies?.join(", ").toUpperCase(),
            }),
          });
        } else {
          this.setState({ validAddress: false, errorMessage: t("payments.invalid-crypto-address", { code: toCanonicalSymbol(currency ?? "").toUpperCase() }) });
        }
      } else {
        this.setState({ validAddress: true, errorMessage: "" });
      }
    } else {
      this.setState({ validAddress: false, errorMessage: "" });
    }
  }

  hasDestinationTag() {
    return this.props.code === "XRP";
  }

  hasNotesTag() {
    return this.props.code === "TON";
  }

  render() {
    const btcLn = this.props.code === "BTC_LIGHTNING";

    const showDestinationTag = this.hasDestinationTag();
    const showNotesTag = this.hasNotesTag();

    let isValid = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const isInputValid = (i: PaymentInput, orderCustom: any) => {
      if (orderCustom && i.name && orderCustom?.[i.name]) {
        if ((i.required || orderCustom[i.name].trim().length > 0) && !inputRegExp.test(orderCustom[i.name])) {
          return true;
        }
      }
      return false;
    };

    const inputs = this.props.context?.inputs ?? this.props.context?.customContext?.input ?? undefined;

    if (inputs) {
      isValid = (inputs as PaymentInput[]).filter((i) => !isInputValid(i, this.props.orderCustom)).length == 0;
    } else {
      isValid = this.addressEntered;
    }

    this.addressEntered = !!(this.props.recipientAddress && this.props.recipientAddress.length > 0);
    return (
      <div className="choose-address-container">
        {inputs && (
          <PaymentInputsComponent
            inputs={inputs}
            inputOrders={this.props.context?.inputOrders}
            optionNames={this.props.context?.providerProperties}
          />
        )}
        {!inputs && (
          <>
            {!btcLn && (
              <div className="withdraw-title">
                <Title
                  animate={true}
                  title={
                    this.state.isCrypto
                      ? t("withdrawPage.addressPhaseTitle")
                      : `${t("forms.email.prompt")} ${this.props.paymentMethod && this.props.paymentMethod.name} ${t("forms.email.label")}:`
                  }
                />
              </div>
            )}
            {btcLn && (
              <>
                <div className="withdraw-title">
                  <span className={"title"}>{t("payments.btc-lightning-invoice-title", { currencyCode: this.props.currency })}</span>
                </div>
                <div className="help-text-wrapper">
                  <span className="help-text">{t("payments.btc-lightning-warning")}</span>
                </div>
              </>
            )}
            <TextField
              type={this.state.storedRecipientAddress.length > 0 && this.state.storedRecipientAddress.startsWith("ln") ? "textarea" : "text"}
              onChange={(e) => {
                this.props.updateAddress && this.props.updateAddress(e.target.value);
                this.setState({ storedRecipientAddress: e.target.value });
              }}
              value={this.state.storedRecipientAddress}
              placeholder={btcLn ? t("payments.btc-lightning-invoice") : this.state.isCrypto ? t("withdrawPage.addressPhaseLabel") : t("forms.email.label")}
            />

            {showDestinationTag && (
              <TextField
                type={"text"}
                onChange={(e) => {
                  this.props.updateDestinationTag?.(e.target.value);
                  this.setState({ storedDestinationTag: e.target.value });
                }}
                value={this.state.storedDestinationTag}
                placeholder={t("payments.destination-tag-optional")}
              />
            )}
            {showNotesTag && (
              <TextField
                type={"text"}
                onChange={(e) => {
                  this.props.updateNotesTag?.(e.target.value);
                  this.setState({ storedNotesTag: e.target.value });
                }}
                value={this.state.storedNotesTag}
                placeholder={t("payments.notes-tag-optional")}
              />
            )}
          </>
        )}
        {this.state.errorMessage.length > 0 && <span className="help-text error">{this.state.errorMessage.length > 1 && this.state.errorMessage}</span>}
        {this.state.destinationTagErrorMessage && (
          <span className="help-text error">{this.state.destinationTagErrorMessage && this.state.destinationTagErrorMessage}</span>
        )}
        <BrandA
          className={"btn btn-cta full-width large"}
          onClick={() => this.props.setWithdrawAmount?.()}
          disabled={!isValid}
        >
          {t("withdrawPage.withdrawButtonText1")}
        </BrandA>
      </div>
    );
  }
}

/**
 * Caption for a destination field. Text declared by the provider wins over the derived key, which is built from the
 * field name alone and so cannot name a field no operator holds a translation for.
 *
 * Falsy-checked rather than null-checked deliberately: the value crosses a Jackson boundary, where a DTO default or a
 * mapping slip turns an absent string into `""` as readily as into null. Blank text would leave the player guessing
 * what belongs in an unlabelled box on a payout form, whereas falling back to the key merely degrades the wording.
 */
function labelFor(input: PaymentInput): string {
  return input.label || t(`payment.form.${input.name}.label`);
}

/**
 * Hint shown beneath a destination field. Same precedence, and falsy-checked for the same reason, as {@link labelFor}.
 */
function hintFor(input: PaymentInput): string {
  return input.hint || t(`payment.form.${input.name}.help`);
}

const PaymentInputsComponent = (props: { inputs: PaymentInput[]; inputOrders?: { [index: string]: string[] }; optionNames?: { [index: string]: string } }) => {
  const orderCustom = useSelector((app: AppState) => app.payments.withdraw.orderCustom ?? {}) as Record<string, string>;

  const dispatch = useDispatch();

  const prevInputs = usePrevious(props.inputs);
  useEffect(() => {
    if (prevInputs != props.inputs) {
      const defaultValues: Record<string, unknown> = {};
      props.inputs.forEach((i) => {
        if (i.defaultValue && i.name) {
          defaultValues[i.name] = i.defaultValue;
        } else if (i.options && i.options.split(",").length > 0 && i.name) {
          //defaultValues[i.name] = i.options.split(",")[0];
        }
      });
      dispatch(updateOrderCustom(defaultValues));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.inputs]);

  const onChange = (name?: string, value?: string) => {
    if (!name) {
      return;
    }
    const update = { ...orderCustom, [name]: value };
    dispatch(updateOrderCustom(update));
  };
  const country = useSelector((app: AppState) => app.user.user?.country);

  return (
    <div className={"form-popup"}>
      {props.inputs.map((i) => {
        if (i.type == PaymentInputType.PHONE_NUMBER) {
          return (
            <div
              className={"form-group"}
              key={i.name}
            >
              <label>{labelFor(i)}</label>
              <PhoneInput
                value={orderCustom[i.name ?? ""] as string}
                country={country?.toLowerCase() ?? ""}
                onChange={(data) => onChange(i.name, data)}
                placeholder={"1 702 123 4567"}
                searchPlaceholder={"Search"}
                enableSearch={true}
                defaultMask={"... ... ... ... ..."}
                alwaysDefaultMask={true}
              />
              <span className={"help"}>{hintFor(i)}</span>
            </div>
          );
        } else if (i.type == PaymentInputType.SELECT) {
          const opts = i.options
            ?.split(",")
            .filter((o) => o?.trim().length > 0)
            .sort()
            .map((o) => (
              <option
                key={o}
                value={o}
              >
                {paymentOptionLabel(i, o, props.optionNames)}
              </option>
            ));

          return (
            <div
              className={"form-group"}
              key={i.name}
            >
              <label>{labelFor(i)}</label>
              <SelectInput
                className={"form-control"}
                onChange={(e) => onChange(i.name, e.target.value)}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                input={{ defaultValue: "" } as any}
              >
                <option
                  value=""
                  disabled={true}
                >
                  {labelFor(i)}
                </option>
                {props.inputOrders?.[i.name ?? ""] && (
                  <>
                    <optgroup label={t("payment.form.popular")}>
                      {props.inputOrders[i.name ?? ""].map((s) => (
                        <option
                          key={s}
                          value={s}
                        >
                          {paymentOptionLabel(i, s, props.optionNames)}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={t("payment.form.all")}>{opts}</optgroup>
                  </>
                )}
                {!props.inputOrders && <>{opts}</>}
              </SelectInput>
              <span className={"help"}>{hintFor(i)}</span>
            </div>
          );
        } else {
          return (
            <div
              className={"form-group"}
              key={i.name}
            >
              <label>{labelFor(i)}</label>
              <input
                placeholder={t(`payment.form.${i.name}.placeholder`)}
                type={"text"}
                className={"form-control"}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                value={orderCustom?.[i.name ?? ""] as string}
                onChange={(e) => onChange(i.name, e.target.value)}
              />
              <span className={"help"}>{hintFor(i)}</span>
            </div>
          );
        }
      })}
    </div>
  );
};
const mapStateToProps = (app: AppState) => {
  return {
    currency: app.payments.withdraw.activeCurrency,
    amount: app.payments.withdraw.amount,
    recipientAddress: app.payments.withdraw.recipientAddress,
    destinationTag: app.payments.withdraw.destinationTag,
    notesTag: app.payments.withdraw.notesTag,
    settings: app.settings.settings,
    global: app.contentful.global,
    paymentMethod: app.payments.withdraw.activeMethod,
    context: app.payments.withdraw.withdrawContext,
    user: app.user.user,
    orderCustom: app.payments.withdraw.orderCustom as Record<string, unknown> | undefined,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => ({
  updateAddress: (recipientAddress: string) => dispatch(updateWithdrawAddress(recipientAddress)),
  updateDestinationTag: (tag: string) => dispatch(updateDestinationTag(tag)),
  updateNotesTag: (tag: string) => dispatch(updateNotesTag(tag)),
  setWithdrawAmount: () => dispatch(setWithdrawAmount()),
  updateAmount: (amount: string) => dispatch(updateWithdrawAmount(amount)),
});

export default connect(mapStateToProps, mapDispatchToProps)(ChooseAddress as React.ComponentType<Props>);
