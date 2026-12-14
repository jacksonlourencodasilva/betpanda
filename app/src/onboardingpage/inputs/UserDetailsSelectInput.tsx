import * as React from "react";
import type { FieldErrors, FieldPath, FieldValues, RegisterOptions, UseFormRegister, UseFormSetValue } from "react-hook-form";
import DOWN_ARROW from "../../assets/down_arrow.svg?react";
import { UserInput } from "../../http/protocol";
import { t } from "../../i18n";
import { selectText } from "../../user/ui/utils";
import { toOptionsArray } from "../user-utils";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

export interface UserDetailsSelectInputProps<T extends FieldValues> {
  input: UserInput;
  setValue: UseFormSetValue<T>;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  options: RegisterOptions<T, FieldPath<T>>;
  attributeOptions: string;
}

export const UserDetailsSelectInput = <T extends FieldValues>(props: UserDetailsSelectInputProps<T>) => {
  const { name, register, errors, options } = props;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fieldError = (name as string).split(".").reduce<any>((prev, segment) => prev?.[segment], errors);
  const hasError = Boolean(fieldError);
  const opts = toOptionsArray(props.attributeOptions);

  const { nameText, invalidText, helpText } = selectText(name as string);

  return (
    <div className={"form-group " + (hasError ? "has-error" : "")}>
      {nameText && nameText.length > 0 && <FormLabel htmlFor={name}>{nameText}</FormLabel>}
      <select
        id={name}
        className={"form-control"}
        {...register(name, options)}
        style={{ backgroundImage: `url(${DOWN_ARROW})` }}
      >
        {opts.map((o) => {
          return (
            <option
              value={o}
              key={o}
            >
              {t("forms." + name + "-opt." + o)}
            </option>
          );
        })}
      </select>
      {helpText.length > 0 && !hasError && <span className="help-block">{helpText}</span>}
      {hasError && (
        <InputError
          // eslint-disable-next-line
          // @ts-ignore
          name={name as string}
          errors={errors}
          invalidText={invalidText}
        />
      )}
    </div>
  );
};
