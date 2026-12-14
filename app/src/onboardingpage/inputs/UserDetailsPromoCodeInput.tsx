import * as React from "react";
import { useWatch, type FieldErrors, type FieldPath, type FieldValues, type RegisterOptions, type UseFormRegister } from "react-hook-form";
import { Text } from "../../core/ui/atoms/Text/Text";
import { UserInput } from "../../http/protocol";
import { t } from "../../i18n";
import { useAppDispatch } from "../../RootReducer";
import { setPendingPromoCode } from "../../user/UserActions";
import { Checkbox } from "../../ui/notifications/NotificationsComponent";
import { formText } from "../user-utils";
import { FormLabel } from "./FormLabel";
import { InputError } from "./InputError";

interface Props<T extends FieldValues> {
  input: UserInput;
  name: FieldPath<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  options?: RegisterOptions<T, FieldPath<T>>;
  handleFocus: React.FocusEventHandler<HTMLElement>;
}

export const UserDetailsPromoCodeInput = <T extends FieldValues>({ name, register, errors, options, handleFocus }: Props<T>) => {
  const [showInput, setShowInput] = React.useState(false);
  const dispatch = useAppDispatch();

  // NS-2059: mirror the promo code typed here into Redux so the SSO (social) login path
  // can attach it to the SSOLoginRequest — the registration modal and the SSO listener
  // live in disjoint subtrees, so Redux is the shared carrier.
  const promoCodeValue = useWatch<T>({ name });

  React.useEffect(() => {
    dispatch(setPendingPromoCode(typeof promoCodeValue === "string" && promoCodeValue.length > 0 ? promoCodeValue : null));
  }, [dispatch, promoCodeValue]);

  React.useEffect(() => {
    return () => {
      dispatch(setPendingPromoCode(null));
    };
  }, [dispatch]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fieldError = (name as string).split(".").reduce<any>((prev, segment) => prev?.[segment], errors);
  const hasError = Boolean(fieldError);

  const { nameText, invalidText, helpText, placeholder } = formText(name as string);
  return (
    <div
      onBlur={handleFocus}
      className={"form-group " + (hasError ? "has-error" : "")}
    >
      <div style={{ marginBottom: ".7rem" }}>
        <Text
          as="label"
          size="s"
          className="forms-label"
        >
          <Checkbox
            checked={showInput}
            onChange={(e) => setShowInput(e?.target.checked ?? false)}
          />
          {t("forms.promoCode.label")}
        </Text>
      </div>
      {showInput && (
        <>
          {nameText && nameText.length > 0 && <FormLabel htmlFor={name}>{nameText}</FormLabel>}
          <input
            id={name}
            onFocus={handleFocus}
            placeholder={placeholder}
            className={"form-control testos"}
            {...register(name, options)}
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
        </>
      )}
    </div>
  );
};
