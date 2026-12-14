import * as React from "react";
import { useEffect, useState } from "react";
import {
  useFormContext,
  type FieldErrors,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import PhoneInput from "react-phone-input-2";
import { useSelector } from "react-redux";
import { UserInput } from "../../http/protocol";
import { AppState } from "../../RootReducer";
import { PHONE_REGEX } from "../../user/ui/form";
import { selectText, usePrevious } from "../../user/ui/utils";
import { PHONE_INPUT_CLASSNAME, PHONE_INPUT_TABINDEX, setTabIndex } from "../../utils/tabindex";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

interface UserDetailsPhoneInputProps<T extends FieldValues> {
  input: UserInput;
  setValue: UseFormSetValue<T>;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  options: RegisterOptions<T, FieldPath<T>>;
  handleFocus: React.FocusEventHandler<HTMLElement>;
}

export const UserDetailsPhoneInput = <T extends FieldValues>(props: UserDetailsPhoneInputProps<T>) => {
  const { getValues } = useFormContext();
  const { name, register, errors, options, setValue } = props;
  // Show the error only after blur, so typing a partial number never flashes it mid-typing.
  // TODO: route blur through RHF — setValue(..., { shouldTouch: true }) or register().onBlur —
  // and gate on touchedFields[name] instead of this local flag. Not done here because the
  // registered element is a hidden input and the visible phone field is synced via setValue
  // without shouldTouch, so RHF never marks the field touched.
  const [touched, setTouched] = useState(false);
  const hasError = touched && !!errors[name];
  const { nameText, invalidText, helpText } = selectText(name as string);
  let def = "";
  if (typeof getValues(name) === "string") {
    def = getValues(name) as string;
  }
  const [phone, setPhone] = useState(def);
  const country = useSelector((app: AppState) => app.user.user?.country);
  const prevPhone = usePrevious(phone);

  React.useEffect(() => {
    setTabIndex(PHONE_INPUT_CLASSNAME, PHONE_INPUT_TABINDEX);
  }, []);

  useEffect(() => {
    if (phone != prevPhone || errors?.[name]?.message != "") {
      let reValidate = false;
      if (!prevPhone) {
        // First change out of empty (e.g. a paste): validate now only if already complete/valid,
        // so a single paste enables the button but a partial typed number isn't flagged early.
        reValidate = PHONE_REGEX.test(phone);
      } else if (phone != prevPhone) {
        reValidate = true;
      } else if ((errors?.[name]?.message ?? "") == "") {
        reValidate = true;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setValue(name, phone as any, { shouldValidate: reValidate });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, prevPhone]);

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    setTouched(true);
    props.handleFocus(event);
  };

  return (
    <div
      onBlur={handleBlur}
      className={"form-group " + (hasError ? "has-error" : "")}
    >
      <FormLabel htmlFor={name}>{nameText}</FormLabel>
      <input
        type={"text"}
        {...register(name, options)}
        style={{ display: "none" }}
      />
      <PhoneInput
        // The registered input is not rendered, so the label has to point at the
        // control the player can actually focus.
        inputProps={{ id: name }}
        onFocus={props.handleFocus}
        value={phone}
        country={country?.toLowerCase() ?? ""}
        onChange={(data) => setPhone(data)}
        placeholder={"1 702 123 4567"}
        searchPlaceholder={"Search"}
        enableSearch={true}
        defaultMask={"... ... ... ... ..."}
        alwaysDefaultMask={true}
      />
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
