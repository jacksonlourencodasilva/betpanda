import moment from "moment";
import * as React from "react";
import { useEffect, useState } from "react";
import {
  useFormContext,
  type FieldErrors,
  type FieldErrorsImpl,
  type FieldPath,
  type FieldValues,
  type Merge,
  type RegisterOptions,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Text } from "../../core/ui/atoms/Text/Text";
import { UserInput } from "../../http/protocol";
import { t } from "../../i18n";
import { SelectInput } from "../../user/ui/form";
import { formText } from "../user-utils";
import { InputError } from "./InputError";

export const UserDetailsDateInput = <T extends FieldValues>(props: {
  input: UserInput;
  setValue: UseFormSetValue<T>;
  minAge: number;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  options: RegisterOptions<T, FieldPath<T>>;
}) => {
  const { name, register, errors, options } = props;

  const { getValues } = useFormContext();

  let defArray: string[] = [];
  if (typeof getValues(name) === "string") {
    const val = getValues(name) as string;
    defArray = val.split("-");
  }

  const [year, setYear] = useState(defArray.length > 0 ? parseInt(defArray[0]) : new Date().getFullYear() - props.minAge);
  const [month, setMonth] = useState(defArray.length > 1 ? parseInt(defArray[1]) : 1);
  const [day, setDay] = useState(defArray.length > 2 ? parseInt(defArray[2]) : 1);

  useEffect(() => {
    if (moment().days(1).year(year).month(month).daysInMonth() <= day + 1) {
      setDay(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month]);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    props.setValue(name, (year + "-" + (month < 10 ? "0" + month : month) + "-" + (day < 10 ? "0" + day : day)) as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, day]);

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
  const { nameText, invalidText, helpText } = formText(name);
  const inputRegister = register(name, options);

  const currentDate = new Date();
  return (
    <div className={"form-group " + (hasError ? "has-error" : "")}>
      {/* The date is split across three selects, so no single control owns this
          caption — it names the group, and a label element with nothing to label
          would be a broken promise to assistive tech. */}
      <Text
        as="span"
        size="s"
        id={`${name}-label`}
        className="forms-label"
      >
        {nameText}
      </Text>
      <div
        className={"dob-selector"}
        role="group"
        aria-labelledby={`${name}-label`}
      >
        <input
          type={"text"}
          style={{ display: "none" }}
          {...inputRegister}
        />
        <SelectInput
          name={"year"}
          aria-label={t("forms.date-of-birth.year", undefined, "Year")}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          input={{ value: year.toString() } as any}
          className={"form-control year"}
          onChange={(e) => setYear(parseInt(e.target.value))}
        >
          {[...Array(100)].map((e, i) => {
            const displayYear = currentDate.getFullYear() - props.minAge - i;
            return (
              <option
                key={displayYear}
                value={displayYear}
              >
                {displayYear}
              </option>
            );
          })}
        </SelectInput>
        <SelectInput
          name={"month"}
          aria-label={t("forms.date-of-birth.month", undefined, "Month")}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          input={{ value: month.toString() } as any}
          className={"form-control month"}
          onChange={(e) => setMonth(parseInt(e.target.value))}
        >
          {[...Array(12)].map((e, i) => {
            const month = i + 1;
            return (
              <option
                key={month}
                value={month}
              >
                {moment().month(i).format("MMMM")}
              </option>
            );
          })}
        </SelectInput>
        <SelectInput
          name={"day"}
          aria-label={t("forms.date-of-birth.day", undefined, "Day")}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          input={{ value: day.toString() } as any}
          className={"form-control day"}
          onChange={(e) => setDay(parseInt(e.target.value))}
        >
          {[
            ...Array(
              moment()
                .days(1)
                .year(year)
                .month(month - 1)
                .daysInMonth(),
            ),
          ].map((e, i) => {
            return (
              <option
                key={i + 1}
                value={i + 1}
              >
                {i + 1}
              </option>
            );
          })}
        </SelectInput>
      </div>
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
