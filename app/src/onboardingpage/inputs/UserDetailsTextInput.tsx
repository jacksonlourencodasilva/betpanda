import { FocusEventHandler } from "react";
import type { FieldValues, FieldErrors, UseFormRegister, RegisterOptions, FieldPath } from "react-hook-form";

import { UserInput } from "../../http/protocol";
import { formText } from "../user-utils";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

export interface UserDetailsTextInputProps<T extends FieldValues> {
  input: UserInput;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  /** Validation rules */
  options?: RegisterOptions<T, FieldPath<T>>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  /** HTML input type (e.g. "email", "password"); optional */
  type?: string;
}

export function UserDetailsTextInput<T extends FieldValues>({ name, register, errors, options, onFocus, onBlur, type }: UserDetailsTextInputProps<T>) {
  const key = name as string;
  const { nameText, helpText, invalidText, placeholder } = formText(key);

  // Manually drill into nested errors
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fieldError = key.split(".").reduce<any>((prev, segment) => prev?.[segment], errors);
  const hasError = Boolean(fieldError);

  return (
    <div
      onBlur={onBlur}
      className={`form-group ${hasError ? "has-error" : ""}`}
    >
      {nameText && <FormLabel htmlFor={key}>{nameText}</FormLabel>}

      <input
        id={key}
        {...(type ? { type } : {})}
        placeholder={placeholder}
        className="form-control testos"
        {...register(name, options)}
        onFocus={onFocus}
      />

      {!hasError && helpText && <span className="help-block">{helpText}</span>}

      {hasError && (
        <InputError
          // eslint-disable-next-line
          // @ts-ignore
          name={key}
          errors={errors}
          invalidText={invalidText}
        />
      )}
    </div>
  );
}
