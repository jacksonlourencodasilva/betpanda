import * as React from "react";
import type { FieldErrors, RegisterOptions, UseFormRegister } from "react-hook-form";
import { useSelector } from "react-redux";
import DOWN_ARROW from "../../assets/down_arrow.svg?react";
import { Country, UserInput } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";
import { selectText } from "../../user/ui/utils";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

export const toTranslation = (c: Country) => {
  const locale = getContainer().getSettingsService().getActiveLocale().code;
  let translation = c.translations?.[locale];
  if (!translation) {
    translation = c.translations?.["en"];
  }
  return translation;
};
export const UserDetailsCountrySelect = (props: {
  input: UserInput;
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: UseFormRegister<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errors: FieldErrors<any>;
  options: RegisterOptions;
}) => {
  const { name, register, errors, options } = props;
  const countries = useSelector((app: AppState) => app.journey.journey?.countries ?? []);
  const hasError = !!errors[name];
  const { nameText, invalidText, helpText } = selectText(name);
  const country = useSelector((app: AppState) => app.user.user?.country);

  return (
    <div className={"form-group " + (hasError ? "has-error" : "")}>
      <FormLabel htmlFor={name}>{nameText}</FormLabel>
      <select
        id={name}
        className={`form-control`}
        style={{ backgroundImage: `url(${DOWN_ARROW})` }}
        defaultValue={country}
        {...register(name, options)}
      >
        {countries.map((c) => (
          <option
            key={c.alpha2}
            value={c.alpha2}
          >
            {toTranslation(c)}
          </option>
        ))}
      </select>

      {helpText.length > 0 && !hasError && <span className="help-block">{helpText}</span>}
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
