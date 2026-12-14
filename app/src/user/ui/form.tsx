import { useState } from "react";
import { t } from "../../i18n";
import { COUNTRIES } from "./Countries";
import { ShowHidePassword } from "./ShowHidePassword";
import "./styles/form.scss";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/bootstrap.css";
import { InputSwitch } from "../../core/ui/atoms/InputSwitch/InputSwitch";
import clsx from "clsx";

interface FormInput {
  name: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string) => void;
  onBlur?: (event?: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onFocus?: (event?: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

interface FormMeta {
  touched?: boolean;
  error?: string;
  warning?: string;
  asyncValidating?: boolean;
}

interface PhoneFieldProps {
  country?: string;
  input: FormInput;
  disabled?: boolean;
  text?: string;
  nameOverride?: string;
  style?: React.CSSProperties;
  focus?: () => void;
  blur?: () => void;
  hideHelp?: boolean;
  valueText?: string;
  meta: FormMeta;
  "data-testid"?: string;
}

interface FieldProps {
  input: FormInput;
  disabled?: boolean;
  text?: string;
  nameOverride?: string;
  type?: string;
  hideHelp?: boolean;
  tabIndex?: number;
  position?: string;
  valueText?: string;
  autoFocus?: boolean;
  meta: FormMeta;
  "data-testid"?: string;
}

interface SelectProps {
  input: FormInput;
  values: Array<{ key?: string | number; value?: string | number } | string | number>;
  meta: FormMeta;
  "data-testid"?: string;
}

interface CountriesProps {
  input: FormInput;
  hideLabel?: boolean;
  meta: FormMeta;
  "data-testid"?: string;
}

interface CheckboxProps {
  input: FormInput;
  text?: string;
  label?: string;
  defaultChecked?: boolean;
  meta: FormMeta;
  "data-testid"?: string;
}

interface UserAttributeCheckboxProps {
  input: FormInput;
  "data-testid"?: string;
  "aria-label"?: string;
}

interface UserAttributesFieldProps {
  input: FormInput;
  text?: string;
  tabIndex?: number;
  position?: string;
  dropdownSelect?: string;
  userAttributesKey?: string;
  userAttributesHelp?: string;
  regex?: RegExp;
  maxLength?: number;
  minLength?: number;
  withDropdown?: boolean;
  name?: string;
  optionsDropdown?: string[];
  showHelpAlways?: boolean;
  validRegex?: RegExp;
  meta: FormMeta;
  "data-testid"?: string;
}

interface SelectInputProps {
  children: React.ReactNode;
  input?: FormInput;
  name?: string;
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  "data-testid"?: string;
  /** Accessible name, for selects that a visible caption cannot name on its own. */
  "aria-label"?: string;
}

export const EMAIL_REGEXP_NO_WILDCARD =
  /^$|^(([^+<>()[\]\\.,;:\s@"]+(\.[^+<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
export const EMAIL_REGEXP_ALLOW_WILDCARD =
  /^$|^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
export const PHONE_REGEX = /^[1-9][0-9]{4,20}$/;
export const renderPhoneNumberField = ({
  country,
  input,
  disabled,
  text,
  nameOverride,
  style,
  focus,
  blur,
  hideHelp,
  valueText,
  meta: { touched, error },
  "data-testid": dataTestId,
}: PhoneFieldProps) => {
  const name = input.name;
  let placeholder = name;
  if (nameOverride) {
    placeholder = nameOverride;
  }
  const displayError = touched && error;
  const labelText = valueText != undefined ? valueText : t("forms." + placeholder + ".label");

  return (
    <div className={"form-group " + (displayError ? "has-error" : "")}>
      <div className={text != undefined ? "form-container" : ""}>
        <>
          <label
            htmlFor={labelText}
            hidden={true}
          >
            {labelText}
          </label>
          <PhoneInput
            country={country ?? ""}
            value={input.value}
            onFocus={focus}
            onBlur={blur}
            onChange={input.onChange}
            placeholder={"1 702 123 4567"}
            searchPlaceholder={"Search"}
            enableSearch={true}
            defaultMask={"... ... ... ... ..."}
            alwaysDefaultMask={true}
            disabled={disabled}
            inputStyle={style}
            data-testid={dataTestId}
          />
        </>
        {!hideHelp && !displayError && <span className="help-block">{t("forms." + placeholder + ".help")}</span>}
        {displayError && !hideHelp && <span className="help-block">{error}</span>}
      </div>
    </div>
  );
};
export const renderField = ({
  input,
  disabled,
  text,
  nameOverride,
  type,
  hideHelp,
  tabIndex,
  position,
  valueText,
  autoFocus,
  meta: { touched, error },
  "data-testid": dataTestId,
}: FieldProps) => {
  const name = input.name;
  let placeholder = name;
  if (nameOverride) {
    placeholder = nameOverride;
  }
  const displayError = touched && error;
  const labelText = valueText != undefined ? valueText : t("forms." + placeholder + ".label");
  const positionClass = position ? position : "";

  return (
    <div className={"form-group " + (displayError ? "has-error" : "")}>
      <div className={text != undefined ? "form-container" : ""}>
        {type == "password" ? (
          <ShowHidePassword>
            {({ show }) => (
              <>
                <label
                  htmlFor={labelText}
                  hidden={true}
                >
                  {labelText}
                </label>
                <input
                  id={labelText}
                  autoComplete={"new-password"}
                  className={`form-control ${positionClass}`}
                  placeholder={labelText}
                  type={show ? "text" : "password"}
                  tabIndex={tabIndex ? tabIndex : 0}
                  {...input}
                  disabled={disabled}
                  data-testid={dataTestId}
                />
              </>
            )}
          </ShowHidePassword>
        ) : (
          <>
            <label
              htmlFor={labelText}
              hidden={true}
            >
              {labelText}
            </label>
            <input
              id={labelText}
              autoComplete={"new-password"}
              className={`form-control ${positionClass}`}
              placeholder={labelText}
              type={type}
              tabIndex={tabIndex ? tabIndex : 0}
              {...input}
              disabled={disabled}
              autoFocus={autoFocus}
              data-testid={dataTestId}
            />
          </>
        )}
        {!hideHelp && !displayError && <span className="help-block">{t("forms." + placeholder + ".help")}</span>}
        {displayError && !hideHelp && <span className="help-block">{error}</span>}
      </div>
    </div>
  );
};

export const renderSelect = ({ input, values, "data-testid": dataTestId }: SelectProps) => {
  return (
    <select
      {...input}
      data-testid={dataTestId}
    >
      {values.map((v: { key?: string | number; value?: string | number } | string | number) => {
        const key = typeof v === "object" && v.key !== undefined ? v.key : v;
        return (
          <option
            key={String(key)}
            value={String(key)}
          >
            {typeof v === "object" && v.value !== undefined ? String(v.value) : String(v)}
          </option>
        );
      })}
    </select>
  );
};

export const renderCountries = ({ input, hideLabel, meta: { error }, "data-testid": dataTestId }: CountriesProps) => {
  const name = input.name;
  const displayError = error;
  const labelText = t("forms." + name + ".label");
  return (
    <div style={{ marginTop: "45px" }}>
      <div className={"form-control"}>
        {!hideLabel && <label className={"select-label"}>{labelText}</label>}
        <select
          {...input}
          data-testid={dataTestId}
        >
          {[""].concat(COUNTRIES).map((c) => (
            <option
              key={c}
              value={c}
            >
              {c}
            </option>
          ))}
        </select>
        {displayError && <span className="help-block">{error}</span>}
      </div>
    </div>
  );
};

export const renderCheckbox = ({ input, label, meta: { touched, error }, "data-testid": dataTestId }: CheckboxProps) => {
  const displayError = touched && error;
  return (
    <div className={"form-group " + (displayError ? "has-error" : "")}>
      <div className={"form-container"}>
        <label className={"wrapper"}>
          <input
            className={"checkbox"}
            data-testid={dataTestId}
            {...input}
            type="checkbox"
          />
          <span className={"checkmark"}></span>
          {label}
        </label>
      </div>
    </div>
  );
};

export const RenderUserAttributeCheckbox = ({ input, "data-testid": dataTestId, "aria-label": ariaLabel }: UserAttributeCheckboxProps) => {
  return (
    <InputSwitch
      id={input.name}
      name={input.name}
      checked={input.value ? true : false}
      onChange={input.onChange}
      data-testid={dataTestId}
      aria-label={ariaLabel}
    />
  );
};

export const RenderUserAttributesField = ({
  input,
  text,
  tabIndex,
  position,
  userAttributesKey,
  userAttributesHelp,
  maxLength,
  minLength,
  withDropdown,
  name,
  optionsDropdown,
  showHelpAlways = false,
  meta: { touched, error },
  "data-testid": dataTestId,
}: UserAttributesFieldProps) => {
  const displayError = touched && error;
  const labelText = userAttributesKey && t(userAttributesKey);
  const helpText = userAttributesHelp && t(userAttributesHelp);
  const positionClass = position ? position : "";
  const [click, setClick] = useState(false);
  const [leave, setLeave] = useState(false);
  const isClick = () => {
    setClick(true);
    setLeave(false);
  };
  const isLeave = () => {
    setLeave(true);
    setClick(false);
  };

  return (
    <div className={"form-group " + (displayError ? "has-error" : "")}>
      {!withDropdown ? (
        <div className={text != undefined ? "form-container" : ""}>
          <input
            className={`form-control ${positionClass}`}
            placeholder={labelText}
            tabIndex={tabIndex ? tabIndex : 0}
            maxLength={maxLength}
            size={maxLength}
            minLength={minLength}
            {...input}
            onBlur={isLeave}
            onFocus={isClick}
            data-testid={dataTestId}
          />
        </div>
      ) : (
        <div className={text != undefined ? `${"form-container"} ${text}` : ""}>
          <SelectInput
            name={name}
            input={input}
            data-testid={dataTestId}
          >
            <option
              value=""
              className="optionSelect"
            >
              {labelText}
            </option>
            {optionsDropdown &&
              optionsDropdown.map((option: string) => (
                <option
                  value={option}
                  key={option}
                  className="optionSelect"
                >
                  {t(`${userAttributesKey}-opt.${option}`)}
                </option>
              ))}
          </SelectInput>
        </div>
      )}
      {!showHelpAlways && click && !leave ? <span className="help-block">{helpText}</span> : null}
      {showHelpAlways ? <span className="help-block">{helpText}</span> : null}
    </div>
  );
};

export const SelectInput = (props: SelectInputProps) => (
  <select
    name={props.name}
    onChange={props.onChange}
    className={clsx(props.className ?? "form-control", "select-input")}
    data-testid={props["data-testid"]}
    aria-label={props["aria-label"]}
    {...props.input}
  >
    {props.children}
  </select>
);
