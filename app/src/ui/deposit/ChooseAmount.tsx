import { connect, useSelector } from "react-redux";
import { Dispatch } from "redux";
import { AmountInput } from "../../core/ui/molecules/AmountInput/AmountInput";
import { translateWithPlaceholders } from "../../core/utils/i18nUtils";
import { hasFiatExchangeAmount, toFiatAmount } from "../../currency/currency-utils";
import { CurrencyDefinition, DepositContext, TransferLimit } from "../../http/protocol";
import { t } from "../../i18n";
import { initDeposit, updateDepositAmount } from "../../payments/DepositActions";
import { AppState } from "../../RootReducer";
import { getDepositContext } from "../../selectors/payments-selectors";
import { getCurrencyDefinitions, getPreferredFiatExchange } from "../../selectors/settings-selectors";
import { getIsGlifeAndEmbedded } from "../../selectors/shared-selectors";
import { BrandA } from "../buttons/buttons";
import { validateDepositAmountWithFirstTimeLimit } from "../../utils/depositValidation";
import "./styles/Deposit.scss";

interface Props {
  update?: typeof updateDepositAmount;
  showPossibleErrors?: () => void;
  initDeposit?: () => void;
  currency?: string;
  amount?: string;
  amountValid?: boolean;
  handleOnClick?: () => void;
  userSettings?: { [index: string]: string };
  context?: DepositContext;
  currencyDefinitions: CurrencyDefinition[];
  preferredExchangeCurrency: string;
  transferLimits?: TransferLimit[];
  inputMode?: "decimal" | "numeric";
}
export const ChooseAmount = (props: Props) => {
  const isGlifeAndEmbedded = useSelector(getIsGlifeAndEmbedded);
  const activeCurrency = isGlifeAndEmbedded ? "P" : props.currency;
  const amount = props.amount && props.amountValid ? `${props.amount} ${activeCurrency}` : "";
  const key = isGlifeAndEmbedded ? "glife.deposit.buttonText" : "cashier.buttonText";
  const buttonText = translateWithPlaceholders(key, { amount: String(amount) });

  let presetBaseAmount: number = (props.transferLimits && props.transferLimits.filter((tl) => tl.currency === props.currency)[0]?.defaultDepositAmount) || 2;
  let userPrevDepositAmount: number | null = null;

  if (props.userSettings) {
    const preferred = props.userSettings["last_deposit_amount_" + activeCurrency];

    if (preferred && !isNaN(Number(preferred))) {
      userPrevDepositAmount = Number(preferred);
    }
  }

  if (userPrevDepositAmount !== null && userPrevDepositAmount !== 0) {
    if (userPrevDepositAmount === props.context?.minDeposit) {
      presetBaseAmount = userPrevDepositAmount * 2;
    } else if (userPrevDepositAmount === props.context?.maxDeposit) {
      presetBaseAmount = userPrevDepositAmount / 2;
    } else {
      presetBaseAmount = userPrevDepositAmount;
    }
  }

  let option1 = presetBaseAmount / 2;
  let option2 = presetBaseAmount;
  let option3 = presetBaseAmount * 2;

  const maxFractionalDigits = props.currencyDefinitions.find((cd) => cd.code === props.currency)?.fractionalDigits || 0;

  const formatAmount = (amount: number): string => {
    return amount.toFixed(maxFractionalDigits);
  };

  // Ensure option1 doesn't fall below minimum deposit
  if (presetBaseAmount && props.context?.minDeposit && option1 < props.context.minDeposit) {
    option1 = props.context.minDeposit;

    // Recalculate options if they collapsed into the same value
    if (option1 === option2) {
      option2 = option1 * 2;
      option3 = option1 * 3;
    }
  }

  // Cap option 3 at maximum deposit to prevent overflow
  if (props.context?.maxDeposit && option3 > props.context.maxDeposit) {
    option3 = props.context.maxDeposit;

    // Recalculate option 2 if it matches the capped maximum
    if (option2 === option3) {
      option2 = option3 / 2;

      // Recalculate option1 if it collapsed into option2
      if (option1 === option2) {
        option1 = option2 / 2;
      }
    }
  }

  option1 = parseFloat(formatAmount(option1));
  option2 = parseFloat(formatAmount(option2));
  option3 = parseFloat(formatAmount(option3));

  const presets = presetBaseAmount ? [option1, option2, option3] : [];

  const showPossibleErrors = () => {
    props.showPossibleErrors && props.showPossibleErrors();
  };

  const currencyDefinition = props.currencyDefinitions.find((cd) => cd.code === props.currency);
  const validation = amountValid(props.amount, props.context, props.amountValid, currencyDefinition?.fractionalDigits);
  const errorText: string = validation.errorText;
  const validAmount: boolean = validation.valid;

  return (
    <div className={"choose-amount-container container"}>
      {presets && (
        <>
          <span className="row">{t("cashier.choose-amount")}</span>
          <div className="row">
            <AmountInput
              data-testid="deposit-amount-input"
              value={props.amount || ""}
              onChange={(value) => props.update && props.update(value)}
              currencySymbol={currencyDefinition?.prefixSymbol || currencyDefinition?.postfixSymbol}
              presets={presets}
              inputProps={{
                onBlur: () => showPossibleErrors(),
                inputMode: props.inputMode,
              }}
            />
          </div>
          {props.amount !== "" && errorText && (
            <span className={errorText !== undefined && errorText !== "" ? `text visible error row` : "text"}>{errorText}</span>
          )}
        </>
      )}
      {props.amount &&
        props.amountValid &&
        props.currency &&
        hasFiatExchangeAmount(props.currency, props.preferredExchangeCurrency, props.currencyDefinitions) && (
          <div className={"row"}>
            <div className={"exchange-amount"}>
              {t("cashier.approximately")} {toFiatAmount(props.currency, parseFloat(props.amount), props.preferredExchangeCurrency, props.currencyDefinitions)}
            </div>
          </div>
        )}

      <div className={"row button-wrapper"}>
        <div className={"col-12 button"}>
          {!props.handleOnClick && (
            <BrandA
              className={"btn btn-cta full-width large"}
              disabled={!validAmount}
              onClick={() => props.initDeposit && props.initDeposit()}
            >
              {buttonText}
            </BrandA>
          )}
          {props.handleOnClick && (
            <BrandA
              className={"btn btn-cta full-width large"}
              disabled={!validAmount}
              onClick={() => props.handleOnClick && props.handleOnClick()}
            >
              {buttonText}
            </BrandA>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Validates deposit amount with detailed error messages for UI display.
 * This function extends the shared validation with UI-specific error handling.
 *
 * @param amount The deposit amount to validate
 * @param context The deposit context containing limits
 * @param isAmountValid Whether the amount format is valid
 * @param fractionalDigits Maximum allowed decimal places
 * @returns Object containing validation result and error text for UI
 */
const amountValid = (
  amount: string | undefined,
  context?: DepositContext,
  isAmountValid?: boolean,
  fractionalDigits?: number,
): { errorText: string; valid: boolean } => {
  const amountBig = Number(amount);
  const isAmountNaN = isNaN(amountBig);

  // Check for comma usage (should use dot)
  if (!isAmountValid && amount?.indexOf(",") !== -1) {
    return { errorText: t("withdraw.dotInsteadOfCommaError"), valid: false };
  }

  // Check for invalid number format
  if (isAmountNaN) {
    return { errorText: t("withdraw.onlyNumbersError"), valid: false };
  }

  // Check decimal places
  if (amount && amount.includes(".")) {
    const decimalPart = amount.split(".")[1];
    if (decimalPart && fractionalDigits !== undefined && decimalPart.length > fractionalDigits) {
      return { errorText: t("deposit.amountErrorMaxDecimals") + ": " + fractionalDigits, valid: false };
    }
  }

  // Check for zero amount
  if (amountBig === 0) {
    return { errorText: t("store.bundles.noZeroAmount"), valid: false };
  }

  // Use shared validation for business logic
  const validation = validateDepositAmountWithFirstTimeLimit(amount, context);
  if (!validation.valid) {
    // Map shared validation errors to UI-specific messages
    if (validation.errorMessage?.includes("minimum deposit limit")) {
      return { errorText: t("deposit.amountErrorMinDeposit") + ": " + context?.minDeposit, valid: false };
    }
    if (validation.errorMessage?.includes("maximum deposit limit")) {
      return { errorText: t("deposit.amountErrorMaxDeposit") + ": " + context?.maxDeposit, valid: false };
    }
    if (validation.errorMessage?.includes("First-time deposit amount is below minimum limit")) {
      return { errorText: t("deposit.amountErrorFirstTimeDepositLimit") + ": " + context?.firstTimeDepositLimit, valid: false };
    }
    return { errorText: validation.errorMessage || t("store.bundles.noZeroAmount"), valid: false };
  }

  return { errorText: "", valid: true };
};

const mapStateToProps = (app: AppState) => {
  return {
    method: app.payments.deposit.activeMethod,
    currency: app.payments.deposit.activeCurrency,
    userSettings: app.user.user && app.user.user.userSettings,
    amount: app.payments.deposit.amount,
    amountValid: app.payments.deposit.amountValid,
    context: getDepositContext(app),
    currencyDefinitions: getCurrencyDefinitions(app),
    preferredExchangeCurrency: getPreferredFiatExchange(app),
    transferLimits: app.settings.settings?.transferLimits,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => ({
  update: (amount: string) => dispatch(updateDepositAmount(amount)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initDeposit: () => dispatch(initDeposit() as any),
});

export default connect(mapStateToProps, mapDispatchToProps)(ChooseAmount);

export function getIconsByMethod(code: string): string[] {
  switch (code) {
    case "MBKR":
      return ["skrill"];
    case "TRUSTLY":
      return ["trustly"];
    case "CARDPAY":
      return ["visa", "mastercard", "amex"];
    case "test-method":
      return ["test"];
    case "BTC-LIGHTNING":
      return ["btc-ightning"];
    default:
      return [];
  }
}
