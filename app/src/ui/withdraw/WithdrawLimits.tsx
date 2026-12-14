import React from "react";
import { Text } from "../../core/ui/atoms/Text/Text";
import { CurrencyDefinition } from "../../http/protocol";
import { t } from "../../i18n";
import CurrencyFormatter from "../../utils/CurrencyFormatter";

// The backend fills an absent cap with Java's Integer.MAX_VALUE, for uncapped currencies and always for affiliates.
export const NO_WITHDRAW_CAP = 2147483647;

interface WithdrawLimitsProps {
  minimum?: number;
  maximum?: number;
  currency?: CurrencyDefinition;
}

// Hidden until the currency definitions have loaded (the formatter returns "" without a currency), because a limit
// without its amount says nothing. Exact formatting, because validation compares against the unrounded limit.
export const WithdrawLimits: React.FC<WithdrawLimitsProps> = ({ minimum, maximum, currency }) => {
  const formattedMinimum = minimum && minimum > 0 ? CurrencyFormatter.formatWithSymbolExact(currency, minimum) : "";
  const formattedMaximum = maximum && maximum < NO_WITHDRAW_CAP ? CurrencyFormatter.formatWithSymbolExact(currency, maximum) : "";

  return (
    <>
      {formattedMinimum && (
        <Text
          size="s"
          as="div"
          className="help"
        >
          {t("withdraw.min-per-withdrawal", { amount: formattedMinimum }, "Minimum per withdrawal: {{amount}}")}
        </Text>
      )}
      {formattedMaximum && (
        <Text
          size="s"
          as="div"
          className="help"
        >
          {t("withdraw.max-per-withdrawal", { amount: formattedMaximum }, "Maximum per withdrawal: {{amount}}")}
        </Text>
      )}
    </>
  );
};
