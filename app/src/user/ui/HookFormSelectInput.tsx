import clsx from "clsx";
import type { FieldPath, FieldValues, RegisterOptions, UseFormRegister } from "react-hook-form";

import { t } from "../../i18n";

export interface HookFormSelectInputProps<T extends FieldValues> {
  /** Field name to register with react-hook-form. */
  name: FieldPath<T>;
  /** `register` from the parent form's `useForm`. */
  register: UseFormRegister<T>;
  /**
   * i18n key for the field label. Doubles as the option-label namespace:
   * each option's visible text is `t(`${userAttributesKey}-opt.${code}`)`.
   */
  userAttributesKey: string;
  /** Option values (e.g. currency codes); an empty-value placeholder is prepended. */
  options: string[];
  /** Validation rules passed straight to `register`. */
  registerOptions?: RegisterOptions<T, FieldPath<T>>;
  /** Wrapper modifier class mirroring the `RenderUserAttributesField` `form-container ${text}` hook. */
  containerClassName?: string;
  "data-testid"?: string;
}

/**
 * Bootstrap-styled `<select>` wired to react-hook-form. The markup
 * (`form-group` / `form-container` / `form-control select-input` / `optionSelect` / the trailing
 * `help-block` span) and the `${userAttributesKey}-opt.${code}` option-label i18n keys reproduce
 * the `RenderUserAttributesField` dropdown (`src/user/ui/form.tsx`) exactly, so operator CSS and QA
 * selectors keyed off that structure keep matching.
 */
export function HookFormSelectInput<T extends FieldValues>({
  name,
  register,
  userAttributesKey,
  options,
  registerOptions,
  containerClassName,
  "data-testid": dataTestId,
}: HookFormSelectInputProps<T>) {
  return (
    <div className={"form-group"}>
      <div className={clsx("form-container", containerClassName)}>
        <select
          className={"form-control select-input"}
          data-testid={dataTestId}
          aria-label={t(userAttributesKey)}
          {...register(name, registerOptions)}
        >
          <option
            value=""
            className="optionSelect"
          >
            {t(userAttributesKey)}
          </option>
          {options.map((code) => (
            <option
              value={code}
              key={code}
              className="optionSelect"
            >
              {t(`${userAttributesKey}-opt.${code}`)}
            </option>
          ))}
        </select>
      </div>
      {/* Empty by default, but retained: the legacy dropdown always emitted this help-block sibling,
          and operator skins may reserve vertical space against it. */}
      <span className="help-block" />
    </div>
  );
}

export default HookFormSelectInput;
