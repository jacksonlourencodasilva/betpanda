import { useEffect, useRef, useState } from "react";
import "./styles/ChooseScreenNameForm.scss";

import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { UserInfo } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { BrandButton } from "../../ui/buttons/buttons";
import { UserActionTypes } from "../UserActions";

interface FormData {
  screenName?: string;
}

export const ChooseScreenNameForm = () => {
  const dispatch = useDispatch();

  // Form-level submit error held in local state rather than formState.errors, so it never blocks
  // react-hook-form's submit gate — a retry re-invokes onSubmit even with no field edit. The 409
  // response is a field-level error and stays in formState.errors via setError("screenName").
  const [apiError, setApiError] = useState<string | undefined>();

  const onSubmit = (data: FormData) => {
    const userService = getContainer().getUserService();
    userService
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .updateUser(data as any)
      .then((resp: UserInfo) => {
        dispatch({ type: UserActionTypes.USER_INFO_RESPONSE, info: resp });
      })
      .catch((e) => {
        if (e.message === "Request failed with status code 409") {
          setError("screenName", {
            message: "Invalid screen name",
          });
        } else {
          setApiError(e.message);
        }
      });
  };
  const methods = useForm<FormData>({
    reValidateMode: "onChange",
    mode: "onChange",
  });
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid, isSubmitting },
    setError,
  } = methods;

  // Hide a stale submit error once the user edits a field (cosmetic only — not a submit gate).
  useEffect(() => {
    const subscription = watch(() => setApiError(undefined));
    return () => subscription.unsubscribe();
  }, [watch]);

  const formRef = useRef<HTMLFormElement>(null);
  const submitCallback = handleSubmit(onSubmit);
  return (
    <form
      ref={formRef}
      onSubmit={submitCallback}
      className={"form screenname-form popup " + (!isValid ? "error" : "")}
    >
      {apiError && <div className="alert alert-danger">{apiError}</div>}
      <div className={"form-group " + (errors["screenName"] ? "has-error" : "")}>
        <label htmlFor={"screenName"}>{t("forms.screenName.label")}</label>
        <input
          placeholder={t("forms.screenName.label")}
          className={"form-control"}
          data-testid="screenname-input"
          {...register("screenName", {
            minLength: 3,
            maxLength: 25,
            required: true,
            pattern: /^[^$;!"#€%&/()?<>+´']*$/,
          })}
        />
        <span className="help-block">{t("profile.screenNameFormHelpText")}</span>
      </div>

      <BrandButton
        className={"btn btn-cta full-width"}
        disabled={!isValid}
        loading={isSubmitting}
        data-testid="screenname-submit"
      >
        {t("common.continue")}
      </BrandButton>
    </form>
  );
};

export default ChooseScreenNameForm;
