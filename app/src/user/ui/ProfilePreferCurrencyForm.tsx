import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { InputSwitch } from "../../core/ui/atoms/InputSwitch/InputSwitch";
import { Currency, UserAttributeDefinition, UserWriteAccess } from "../../http/protocol";
import { t } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { getFiatExchangeCurrencies, getIsMayaMiniAppContext } from "../../selectors/settings-selectors";
import { updateUserDetails } from "../UserActions";
import { HookFormSelectInput } from "./HookFormSelectInput";

interface FormValues {
  preferredCurrency?: string;
  preferredCashbackCurrency?: string;
  preferredFiatExchangeCurrency?: string;
  displayFiatExchangeIfAvailable?: boolean;
}

interface Props {
  initialValues: FormValues;
  requiredAttributes?: UserAttributeDefinition[];
}

/**
 * Builds the attribute payload dispatched on every field change. `null` clears an attribute —
 * `updateUserDetails` posts the object as-is, so an omitted key leaves the attribute untouched
 * while a `null` value resets it. Empty currency selections reset; the fiat toggle serialises to
 * the string "true"/"false" the backend stores. Attributes the operator only allows at CREATE time
 * are stripped so a change here never tries to overwrite them.
 */
export const mapSavePayload = (
  values: FormValues,
  currencies: Currency[] | undefined,
  requiredAttributes: UserAttributeDefinition[] | undefined,
): { [key: string]: string | null } => {
  const internal: FormValues = { ...values };
  requiredAttributes?.forEach((item) => {
    if (item.userWriteAccess === UserWriteAccess.CREATE) {
      delete internal[item.attributeKey as keyof FormValues];
    }
  });

  const updateAttributes: { [key: string]: string | null } = {};
  const hasMultipleCurrencies = Boolean(currencies && currencies.length > 1);

  if (hasMultipleCurrencies && internal.preferredCurrency !== undefined) {
    updateAttributes.preferredCurrency = internal.preferredCurrency.length > 0 ? internal.preferredCurrency : null;
  }
  if (hasMultipleCurrencies && internal.preferredCashbackCurrency !== undefined) {
    updateAttributes.preferredCashbackCurrency = internal.preferredCashbackCurrency.length > 0 ? internal.preferredCashbackCurrency : null;
  }

  updateAttributes.preferredFiatExchangeCurrency =
    internal.preferredFiatExchangeCurrency && internal.preferredFiatExchangeCurrency.length > 0 ? internal.preferredFiatExchangeCurrency : null;

  if (internal.displayFiatExchangeIfAvailable === true) {
    updateAttributes.displayFiatExchangeIfAvailable = "true";
  } else if (internal.displayFiatExchangeIfAvailable === false) {
    updateAttributes.displayFiatExchangeIfAvailable = "false";
  } else {
    updateAttributes.displayFiatExchangeIfAvailable = null;
  }

  return updateAttributes;
};

export const ProfilePreferCurrencyForm = ({ initialValues, requiredAttributes }: Props) => {
  const dispatch = useAppDispatch();
  const currencies = useAppSelector((app) => app.user?.user?.currencies);
  const fiatCurrencies = useAppSelector(getFiatExchangeCurrencies);
  const isMayaMiniApp = useAppSelector(getIsMayaMiniAppContext);

  const { register, watch, setValue } = useForm<FormValues>({ defaultValues: initialValues });

  // The change subscription must be established once for the form's lifetime; reading the mapping
  // inputs through refs keeps them current without listing them as effect deps, which would tear
  // down and rebuild the subscription whenever a caller passes a fresh `currencies`/`requiredAttributes`.
  const currenciesRef = useRef(currencies);
  currenciesRef.current = currencies;
  const requiredAttributesRef = useRef(requiredAttributes);
  requiredAttributesRef.current = requiredAttributes;

  useEffect(() => {
    const subscription = watch((values) => {
      // `updateUserDetails` posts attribute values that include `null` to clear a preference; its
      // param type predates that and only spells `string`, so assert the concrete payload shape.
      dispatch(updateUserDetails(mapSavePayload(values, currenciesRef.current, requiredAttributesRef.current) as { [key: string]: string }));
    });
    return () => subscription.unsubscribe();
  }, [watch, dispatch]);

  const currencyCodes: string[] = (currencies ?? []).map((currency) => currency.code).filter((code): code is string => Boolean(code));
  const fiatCurrencyCodes: string[] = fiatCurrencies ?? [];
  const hasMultipleCurrencies = Boolean(currencies && currencies.length > 1);

  return (
    <form
      className="form register-form crypto-to-fiat-exchange"
      onSubmit={(e) => e.preventDefault()}
      data-testid="profile-currency-form"
    >
      <div className={"row account-page-row compact"}>
        <div className={"col-md-6"}>
          <label>{t("profile.preferCurrencyTitle")}:</label>
          <span className={"help"}>{t("forms.preferredCurrency.help")}</span>
        </div>
        <div className={"col-md-6 right"}>
          {hasMultipleCurrencies && (
            <HookFormSelectInput
              name={"preferredCurrency"}
              register={register}
              userAttributesKey={"forms.preferredCurrency.label"}
              options={currencyCodes}
              containerClassName={"preferredCurrency"}
              data-testid="profile-currency-preferred"
            />
          )}
        </div>
      </div>
      <div className={"row account-page-row compact"}>
        <div className={"col-md-6"}>
          <label>{t("profile.preferCashbackCurrencyTitle")}:</label>
          <span className={"help"}>{t("forms.preferredCashbackCurrency.help")}</span>
        </div>
        <div className={"col-md-6 right"}>
          {hasMultipleCurrencies && (
            <HookFormSelectInput
              name={"preferredCashbackCurrency"}
              register={register}
              userAttributesKey={"forms.preferredCashbackCurrency.label"}
              options={currencyCodes}
              containerClassName={"preferredCashbackCurrency"}
              data-testid="profile-currency-cashback"
            />
          )}
        </div>
      </div>
      {!isMayaMiniApp && (
        <div className={"row account-page-row compact"}>
          <div className={"col-md-6"}>
            <label>{t("forms.preferredFiatExchangeCurrency.title")}:</label>
            <span className={"help"}>{t("forms.preferredFiatExchangeCurrency.help")}</span>
          </div>
          <div className={"col-md-6 right"}>
            {fiatCurrencyCodes.length > 0 && (
              <HookFormSelectInput
                name={"preferredFiatExchangeCurrency"}
                register={register}
                userAttributesKey={"forms.preferredFiatExchangeCurrency.label"}
                options={fiatCurrencyCodes}
                containerClassName={"preferredFiatExchangeCurrency"}
                data-testid="profile-currency-fiat"
              />
            )}
          </div>
        </div>
      )}
      {!isMayaMiniApp && (
        <div className="row account-page-row">
          <div className={"col-md-6"}>
            <label>{t("forms.displayFiatExchangeIfAvailable.title")}:</label>
            <span className={"help"}>{t("forms.displayFiatExchangeIfAvailable.help")}</span>
          </div>
          <div className={"col-md-6 right"}>
            <InputSwitch
              id={"displayFiatExchangeIfAvailable"}
              name={"displayFiatExchangeIfAvailable"}
              checked={Boolean(watch("displayFiatExchangeIfAvailable"))}
              onChange={(e) => setValue("displayFiatExchangeIfAvailable", e.target.checked, { shouldDirty: true })}
              data-testid="profile-currency-show-fiat"
              aria-label={t("forms.displayFiatExchangeIfAvailable.title")}
            />
          </div>
        </div>
      )}
    </form>
  );
};

export default ProfilePreferCurrencyForm;
