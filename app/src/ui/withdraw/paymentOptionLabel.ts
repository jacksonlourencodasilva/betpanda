import { PaymentInput } from "../../http/protocol";
import { t } from "../../i18n";

/**
 * Caption for one choice of a select field. A name the provider sends for the value wins, so a list the provider owns
 * (a bank directory) reads right without a translation per entry; the derived key stays the fallback.
 */
export function paymentOptionLabel(input: PaymentInput, value: string, optionNames?: { [index: string]: string }): string {
  return optionNames?.[value] || t(`payment.form.${input.name}.opt-${value}`);
}
