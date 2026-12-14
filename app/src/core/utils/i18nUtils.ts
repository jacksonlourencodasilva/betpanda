import { t } from "../../i18n";

/**
 * Translates a key and replaces placeholders with provided values,
 * supporting dynamic placeholder formats and case-insensitive matching.
 *
 * @param key - The translation key from the i18n JSON.
 * @param replacements - Key-value pairs to replace in the translated string.
 *   Example: { amount: "100" }
 * @param formatFn - Optional. A function that formats a placeholder key.
 *   Default: wraps keys with pipes, like `|key|`.
 *
 * @returns Translated string with placeholders replaced, case-insensitively.
 *
 * Example:
 *   translateWithPlaceholders("cashier.buttonText", { amount: "100" });
 *   // Matches and replaces all variants like |amount|, |AMOUNT|, etc.
 */
export function translateWithPlaceholders(
  key: string,
  replacements: Record<string, string>,
  formatFn: (placeholderKey: string) => string = (key) => `|${key}|`,
): string {
  let translated = t(key);

  for (const [replacementKey, replacementValue] of Object.entries(replacements)) {
    const rawPlaceholder = formatFn(replacementKey);
    const escaped = rawPlaceholder.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    translated = translated.replace(regex, replacementValue);
  }

  return translated;
}
