import clsx from "clsx";
import type { FieldErrors, FieldPath, FieldValues, RegisterOptions, UseFormRegister } from "react-hook-form";

import { ShowHidePassword } from "./ShowHidePassword";

export interface HookFormTextInputProps<T extends FieldValues> {
  /** Field name to register with react-hook-form. */
  name: FieldPath<T>;
  /** `register` from the parent form's `useForm`. */
  register: UseFormRegister<T>;
  /** `formState.errors` from the parent form's `useForm`. */
  errors: FieldErrors<T>;
  /** Validation rules passed straight to `register`. */
  options?: RegisterOptions<T, FieldPath<T>>;
  /** HTML input type (defaults to "text"). */
  type?: string;
  placeholder?: string;
  /** Hidden `<label>` text (defaults to `placeholder`). */
  labelText?: string;
  /** Help text shown below the input when there is no error. */
  helpText?: string;
  /** Suppress the help-text span (the parent renders its own). The field error is still shown. */
  hideHelp?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  /** Native `autocomplete` attribute (e.g. "new-password" for reset/registration password fields). */
  autoComplete?: string;
  /**
   * When true, wrap the input in {@link ShowHidePassword} (the eye show/hide affordance) and
   * drive the input `type` from its toggle, reproducing the legacy `renderField` password branch.
   * Opt-in — defaults off, so text-field consumers are unaffected.
   */
  showPasswordToggle?: boolean;
  "data-testid"?: string;
}

/**
 * Reusable react-hook-form text input — the react-hook-form successor to the redux-form
 * `renderField` adapter (`src/user/ui/form.tsx`). Bootstrap-styled
 * (`form-group` / `form-control` / `has-error` / `help-block`) so it is a
 * like-for-like visual match for the legacy forms being migrated off redux-form.
 *
 * Field-level validation errors are shown on the input; server/form-level errors
 * are the parent form's responsibility, keeping the two display channels distinct.
 */
export function HookFormTextInput<T extends FieldValues>({
  name,
  register,
  errors,
  options,
  type = "text",
  placeholder,
  labelText,
  helpText,
  hideHelp,
  autoFocus,
  disabled,
  autoComplete,
  showPasswordToggle,
  "data-testid": dataTestId,
}: HookFormTextInputProps<T>) {
  const fieldError = errors[name];
  const hasError = Boolean(fieldError);
  const label = labelText ?? placeholder;
  // The DOM id is derived from the field name (a stable, unique identity) rather than
  // the human-readable label/placeholder, so ids stay collision-free as this primitive
  // is adopted across the other forms being migrated off redux-form.
  const inputId = name;
  const errorMessage = fieldError?.message as string | undefined;

  // `inputType` is "text"/"password"/... normally; when the show/hide toggle is on it is driven
  // by ShowHidePassword's `show` flag so the eye reveals the value (matching `renderField`).
  const renderInput = (inputType: string) => (
    <input
      id={inputId}
      type={inputType}
      className={"form-control"}
      placeholder={placeholder}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      disabled={disabled}
      data-testid={dataTestId}
      {...register(name, options)}
    />
  );

  return (
    <div className={clsx("form-group", { "has-error": hasError })}>
      <label
        htmlFor={inputId}
        hidden={true}
      >
        {label}
      </label>
      {showPasswordToggle ? <ShowHidePassword>{({ show }) => renderInput(show ? "text" : "password")}</ShowHidePassword> : renderInput(type)}
      {!hideHelp && !hasError && helpText && <span className="help-block">{helpText}</span>}
      {hasError && <span className="help-block input-error">{errorMessage}</span>}
    </div>
  );
}

export default HookFormTextInput;
