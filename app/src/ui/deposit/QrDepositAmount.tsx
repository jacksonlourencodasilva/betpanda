import Big from "big.js";
import { Text } from "../../core/ui/atoms/Text/Text";
import { t } from "../../i18n";
import CurrencyFormatter from "../../utils/CurrencyFormatter";

const AMOUNT_DECIMALS = 2;

// Stands in for the amount in the translated line, so the formatted amount can sit in its own element wherever the locale puts it.
const AMOUNT_PLACEHOLDER = "__QR_DEPOSIT_AMOUNT__";

interface QrDepositAmountProps {
  payment?: { amount?: number; currency?: string };
  /** Whether the amount is the one credited rather than the one asked for. */
  credited?: boolean;
}

/** The amount a QR deposit asks for, so the player can match it against what their banking app shows. */
export const QrDepositAmount = ({ payment, credited }: QrDepositAmountProps): JSX.Element | null => {
  if (payment?.amount == undefined || !payment.currency) {
    return null;
  }
  const line = credited
    ? t("payments.qr-deposit.credited", { amount: AMOUNT_PLACEHOLDER }, "Credited: {{amount}}")
    : t("payments.qr-deposit.amount", { amount: AMOUNT_PLACEHOLDER }, "Amount: {{amount}}");
  // A translation without the placeholder still shows the amount, after its text.
  const [before, after = ""] = line.includes(AMOUNT_PLACEHOLDER) ? line.split(AMOUNT_PLACEHOLDER) : [`${line} `];
  return (
    <Text
      size="m"
      as="div"
      className="text qr-deposit-amount"
      data-testid="qr-deposit-amount"
    >
      {before}
      <span>{CurrencyFormatter.format(new Big(payment.amount), payment.currency, AMOUNT_DECIMALS)}</span>
      {after}
    </Text>
  );
};
