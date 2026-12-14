import React from "react";
import { Text } from "../../core/ui/atoms/Text/Text";
import { t } from "../../i18n";

/** Player-safety notice: a crypto withdrawal sent on the wrong network can be lost, so it is shown to every operator and never follows the withdraw-limits setting. */
export const NetworkWarning: React.FC = () => (
  <Text
    size="s"
    as="div"
    className="help network-warning"
  >
    {t(
      "withdraw.network-warning",
      undefined,
      "Make sure your receiving address supports the selected network. Withdrawals sent to an address on a different network may be lost.",
    )}
  </Text>
);
