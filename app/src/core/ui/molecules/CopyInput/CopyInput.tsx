import { useRef, useState } from "react";
import { Icon } from "../../atoms/Icon/Icon";
import { t } from "../../../../i18n";
import Input from "../../atoms/Input/Input";
import "./CopyInput.scss";

export interface CopyInputProps {
  /** Disable both input and button */
  disabled?: boolean;

  /**
   * The text value displayed in the input field to the user.
   * In referral scenarios, this would be the clean URL without query parameters
   * for better visual presentation (e.g., "https://example.com/?referral=123").
   */
  value: string;

  /**
   * Optional separate value that gets copied to clipboard when user clicks copy button.
   * Use this when you want to copy a different (usually more complete) value than what's displayed.
   * In referral scenarios, this would be the full URL with all required parameters
   * (e.g., "https://example.com/?referral=123?type=registration&modal=user&isReferral=true").
   * If not provided, falls back to using the 'value' prop for copying.
   */
  copyValue?: string;

  /** Additional CSS class names to apply to the wrapper */
  className?: string;

  /**
   * If provided, the copy button displays this text
   * instead of the default copy icon
   */
  buttonText?: string;

  /** Test ID for QA automation */
  "data-testid": string;
}

/**
 * Input component with a copy-to-clipboard button
 *
 * Renders a read-only input field with a copy button that allows users to
 * easily copy the input value to their clipboard with a single click.
 *
 * @param props
 * @param props.disabled - disables both the input and the copy button when true
 * @param props.value - The text value displayed in the input field to the user
 * @param props.copyValue - Optional separate value that gets copied to clipboard when user clicks copy button. If not provided, falls back to using the 'value' prop for copying
 * @param props.className - optional additional wrapper class name
 * @param props.buttonText - if provided, the button will render this text instead of the default icon
 *
 * @example
 * ```tsx
 * // Basic usage - copies the same value that's displayed together with a copy icon as the button
 * <CopyInput value="https://example.com/referral/code123" />
 *
 * // With custom class name
 * <CopyInput value="ABC123" className="referral-code-input" />
 *
 * // With custom button text
 * <CopyInput value="Copy this text" buttonText="Copy Now" />
 *
 * // With custom copy value - displays clean URL but copies full URL with parameters
 * <CopyInput
 *   value="https://example.com/?referral=123"
 *   copyValue="https://example.com/?referral=123?type=registration&modal=user&isReferral=true"
 * />
 *
 * // Disabled state: both input and button are disabled
 * <CopyInput disabled value="Read-only text" />
 * ```
 */

export function CopyInput({ disabled = false, value, copyValue, className = "", buttonText, "data-testid": dataTestId }: CopyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  /**
   * Uses the Clipboard API when available, with fallbacks for older browsers
   */
  const handleCopyToClipboard = async () => {
    if (disabled) {
      return;
    }

    try {
      // Use copyValue if provided, otherwise use value
      const textToCopy = copyValue || value;

      if ("clipboard" in navigator && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 400);

        return;
      }

      if (inputRef.current) {
        // Legacy fallback: execCommand
        inputRef.current.value = textToCopy;
        inputRef.current.select();
        const success = document.execCommand("copy");
        window.getSelection()?.removeAllRanges();

        if (!success) {
          throw new Error("Copy command failed");
        }
      }
    } catch (error) {
      // NS-1718: Show user-friendly error (e.g. toast) when clipboard copy fails
    }
  };

  return (
    <div
      className={`v2-copy-input ${className}`}
      data-testid={dataTestId}
    >
      <Input
        ref={inputRef}
        value={value}
        className={`v2-copy-input__input ${disabled && "v2-copy-input__input--disabled"}`}
        readOnly
        type="text"
        title={value}
        data-testid={`${dataTestId}-input`}
      />
      <button
        type="button"
        onClick={handleCopyToClipboard}
        className={`v2-copy-input__copy-button ${!buttonText ? "icon" : ""} ${copied ? "copied" : ""}`}
        /* Only the icon-only branch needs a name; the other branches render visible text,
           which an aria-label would override. */
        aria-label={copied || buttonText ? undefined : t("ui.actions.copy", undefined, "Copy to clipboard")}
        disabled={disabled}
        data-testid={`${dataTestId}-button`}
      >
        {(copied ? "Copied!" : buttonText) ?? (
          <Icon
            name="copy"
            size={17}
            data-testid={`${dataTestId}-icon`}
          />
        )}
      </button>
    </div>
  );
}
