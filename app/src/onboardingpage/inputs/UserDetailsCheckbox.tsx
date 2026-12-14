import * as React from "react";
import type { FieldErrors, FieldErrorsImpl, FieldPath, FieldValues, Merge, RegisterOptions, UseFormRegister, UseFormSetValue } from "react-hook-form";
import { UserInput } from "../../http/protocol";
import { checkboxText } from "../../user/ui/utils";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

export const UserDetailsCheckbox = <T extends FieldValues>(props: {
  input: UserInput;
  link?: React.ReactNode;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  options?: RegisterOptions<T, FieldPath<T>>;
  defaultChecked?: boolean;
  setValue?: UseFormSetValue<T>;
}) => {
  const { name, register, errors, options } = props;
  let hasError = false;
  if (name.startsWith("attributes.") && errors.attributes) {
    const attributeName = name.replaceAll("attributes.", "");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const errorsAttributes = errors.attributes as keyof FieldErrors | Merge<FieldErrors, FieldErrorsImpl<any>>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    hasError = !!errorsAttributes[attributeName as any];
  } else {
    hasError = !!errors[name];
  }

  const { nameText, invalidText } = checkboxText(name);
  return (
    <div className={"form-group " + (hasError ? "has-error" : "")}>
      <div className={"switch-group"}>
        <div className={"switch"}>
          <input
            type="checkbox"
            id={name}
            className={"switch__input"}
            defaultChecked={props.defaultChecked}
            {...register(name, options)}
          />
          <label
            htmlFor={name}
            className={"switch__label"}
          ></label>
        </div>
        <FormLabel htmlFor={name}>
          {nameText} {props.link}
        </FormLabel>
      </div>
      {hasError && (
        <InputError
          name={name}
          errors={errors}
          invalidText={invalidText}
        />
      )}
    </div>
  );
};
