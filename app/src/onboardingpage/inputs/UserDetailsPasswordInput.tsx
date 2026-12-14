import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import type { FieldError, FieldErrors, FieldPath, FieldValues, RegisterOptions, UseFormRegister, UseFormWatch, Validate } from "react-hook-form";
import { usePasswordPolicy } from "../../core/hooks/usePasswordPolicy";
import { PasswordViolation, UserInput } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { PasswordRequirements } from "../../user/ui/PasswordRequirements";
import { ShowHidePassword } from "../../user/ui/ShowHidePassword";
import {
  DEFAULT_PASSWORD_MAX_LENGTH,
  DEFAULT_PASSWORD_MIN_LENGTH,
  missingCompositionRule,
  PASSWORD_COMPOSITION_CHECKS,
  passwordViolationMessage,
} from "../../user/ui/utils";
import { formText, REPEAT_PASSWORD_VALIDATION_OPTIONS } from "../user-utils";
import { FormLabel } from "./FormLabel";

// The validate endpoint is per-IP rate limited, so the live blocklist probe waits for a typing
// pause rather than firing per keystroke.
const VALIDATE_DEBOUNCE_MS = 400;

export const UserDetailsPasswordInput = <T extends FieldValues>(props: {
  input: UserInput;
  repeat?: string;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  watch: UseFormWatch<T>;
  options: RegisterOptions<T, FieldPath<T>>;
  handleFocus: React.FocusEventHandler<HTMLElement>;
}) => {
  const { name, register, errors, options, watch } = props;
  const value: string = watch(name) || "";

  const descriptor = usePasswordPolicy();
  const [advisoryViolation, setAdvisoryViolation] = useState<PasswordViolation | undefined>();

  const minLength = descriptor?.minLength ?? DEFAULT_PASSWORD_MIN_LENGTH;
  const maxLength = descriptor?.maxLength ?? DEFAULT_PASSWORD_MAX_LENGTH;
  const composition = descriptor?.composition;

  // Only a server refusal renders as text: it arrives through setError with no rule type. Client rule
  // errors carry their rule's type and add no message line; the checklist covers minimum length and
  // character classes only.
  const fieldError = errors[name] as FieldError | undefined;
  const serverRefusal = fieldError && !fieldError.type ? fieldError.message : undefined;

  // The field shows one message at a time. A server refusal supersedes the advisory verdict, which
  // often names the same problem, and a missing character class the checklist already marks as unmet
  // is not repeated as text.
  const shownByChecklist = PASSWORD_COMPOSITION_CHECKS.some(({ rule, violation }) => violation === advisoryViolation && composition?.[rule]);
  const advisoryMessage = serverRefusal || shownByChecklist ? undefined : passwordViolationMessage(advisoryViolation, { minLength, maxLength });

  // Feedback only: a false result surfaces a per-code message, a 429 is swallowed as a skipped
  // cycle, and nothing here ever blocks submit — enforcement stays server-side.
  useEffect(() => {
    if (!value || value.length < minLength) {
      setAdvisoryViolation(undefined);
      return;
    }
    // A validate call outlives the effect when the value changes or the field unmounts mid-flight;
    // this flag drops any response that resolves after teardown so it can never paint a stale
    // message or setState on an unmounted component.
    let active = true;
    const handle = window.setTimeout(() => {
      let service;
      try {
        service = getContainer().getUserService();
      } catch {
        return;
      }
      service
        .validatePassword({ password: value })
        .then((response) => {
          if (active) {
            setAdvisoryViolation(response.valid ? undefined : response.violation);
          }
        })
        .catch((error: { response?: { status?: number } }) => {
          if (active && error?.response?.status !== 429) {
            setAdvisoryViolation(undefined);
          }
        });
    }, VALIDATE_DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [value, minLength]);

  // Carry the caller's validate rules through unchanged alongside the descriptor-driven rules set
  // below: a bare validate function is normalized into a keyed map so react-hook-form's single
  // `validate` slot holds both, rather than one value overwriting the other. The character classes
  // come from the descriptor, which the caller's static options cannot know, so they are their own
  // entry.
  const registerOptions = useMemo<RegisterOptions<T, FieldPath<T>>>(() => {
    const base = props.repeat ? (REPEAT_PASSWORD_VALIDATION_OPTIONS as RegisterOptions<T, FieldPath<T>>) : options;
    const baseValidate = base?.validate;
    const mergedValidate: Record<string, Validate<T[FieldPath<T>], T>> = typeof baseValidate === "function"
      ? { complexity: baseValidate }
      : { ...(baseValidate ?? {}) };
    return {
      ...base,
      required: true,
      minLength: { value: minLength, message: t("error.minLength", { minLength }, "Must be at least {{minLength}} characters") },
      maxLength: { value: maxLength, message: t("error.maxLength", { maxLength }, "Must be at most {{maxLength}} characters") },
      validate: {
        ...mergedValidate,
        composition: (fieldValue) => missingCompositionRule(String(fieldValue ?? ""), composition) === undefined,
      },
    };
  }, [props.repeat, options, minLength, maxLength, composition]);

  return (
    <div className={"form-group " + (errors[name] ? "has-error" : "")}>
      <ShowHidePassword>
        {({ show }) => (
          <>
            <FormLabel htmlFor={name}>{formText(name).nameText}</FormLabel>
            <input
              id={name}
              type={show ? "text" : "password"}
              className="form-control"
              autoComplete="new-password"
              placeholder={formText(name).nameText}
              {...register(name, registerOptions)}
            />
          </>
        )}
      </ShowHidePassword>

      <PasswordRequirements
        value={value}
        minLength={minLength}
        composition={composition}
      />

      {serverRefusal && <span className="help-block input-error">{serverRefusal}</span>}
      {advisoryMessage && <span className="help-block password-blocklist-hint">{advisoryMessage}</span>}
    </div>
  );
};
