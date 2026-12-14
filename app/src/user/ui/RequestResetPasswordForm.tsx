import React, { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router";
import { InputType, ReCaptchaAction, UserLoginPrincipal, UserPrimaryField } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { PrincipalSelector } from "../../onboardingpage/PrincipalSelector";
import { createInput } from "../../onboardingpage/UserDetailsFormStep";
import { executeCaptcha, isReCaptchaActionEnabled } from "../../ReCaptcha";
import { AppState } from "../../RootReducer";
import { BrandButton } from "../../ui/buttons/buttons";
import { UserActionTypes } from "../UserActions";
import { ResetPasswordChannel, UserService } from "../UserService";
import { normalizePhone } from "./utils";

const RequestResetPasswordForm = () => {
  const loginPrincipals = useSelector((app: AppState) => app.journey.journey?.journey?.userLoginPrincipals ?? []);
  const [principal, setPrincipal] = useState(loginPrincipals?.[0] ?? UserLoginPrincipal.EMAIL);
  const [submitting, setSubmitting] = useState(false);
  const stateError = useSelector((app: AppState) => app.user.resetPasswordStatus);
  const settings = useSelector((app: AppState) => app.settings.settings);
  const dispatch = useDispatch();

  const methods = useForm({
    reValidateMode: "onChange",
    mode: "onChange",
  });

  const [inputEvent, setInputEvent] = React.useState<string>("");
  const [localErrorKey, setLocalErrorKey] = React.useState<string | undefined>(undefined);

  const handleFocus = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputEvent(event.type);
  };

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
    watch,
  } = methods;
  const history = useHistory();
  const onSubmit = async (data: { email?: string; phoneNumber?: string }) => {
    setSubmitting(true);
    let channel: ResetPasswordChannel = "email";
    let address = data.email;
    if (principal == UserLoginPrincipal.PHONE_NUMBER) {
      channel = "sms";
      address = normalizePhone(data.phoneNumber) ?? "";
    }
    let captchaToken;
    if (isReCaptchaActionEnabled(ReCaptchaAction.recoverPassword, settings)) {
      try {
        captchaToken = await executeCaptcha(ReCaptchaAction.recoverPassword, settings?.reCaptchaSettings?.siteKey);
      } catch (e) {
        dispatch({ type: UserActionTypes.REQUEST_RECOVER_PASSWORD_ERROR, error: e, channel: channel });
      }
    }
    const userService: UserService = getContainer().getUserService();

    try {
      setLocalErrorKey(undefined);
      await userService.requestResetPassword(address ?? "", channel, captchaToken);

      await dispatch({ type: UserActionTypes.REQUEST_RECOVER_PASSWORD, channel: channel, address: address });

      if (channel == "sms") {
        history.push(`/playnow/resetpassword`);
      }
    } catch (e: unknown) {
      setSubmitting(false);
      // Request password error - show specific message for unverified channels, fallback to generic
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err = e as any;
      const status = err?.response?.status;
      if (status === 403) {
        setLocalErrorKey(channel === "sms" ? "forms.resetPassword.phoneNotVerified" : "forms.resetPassword.emailNotVerified");
      }
      dispatch({ type: UserActionTypes.REQUEST_RECOVER_PASSWORD_ERROR, error: e as Error, channel: channel });
    }
  };
  const input = { type: InputType.LOGIN_PRINCIPAL, field: UserPrimaryField.loginPrincipal, name: "loginPrincipal" };
  return (
    <FormProvider {...methods}>
      <form
        className={`form recover ${inputEvent == "focus" ? "recover-form-focus" : ""}`}
        onSubmit={handleSubmit(onSubmit)}
      >
        {localErrorKey && <div className={"alert alert-danger"}>{t(localErrorKey)}</div>}
        {!localErrorKey && stateError && <div className={"alert alert-danger"}>{t("forms.resetPassword.serverError")}</div>}
        {loginPrincipals.length > 1 && (
          <div className={"form-group-container"}>
            <PrincipalSelector
              principals={loginPrincipals}
              principal={principal}
              hideDescription={true}
              setPrincipal={(p: UserLoginPrincipal) => setPrincipal(p)}
            />
          </div>
        )}

        {createInput(principal, input, register, errors, watch, setValue, undefined, handleFocus)}

        <BrandButton
          className={`btn btn-cta full-width ${isValid ? "btn-focus" : ""}`}
          loading={submitting}
          type="submit"
          disabled={!isValid}
        >
          {t("account.resetPassword")}
        </BrandButton>
      </form>
    </FormProvider>
  );
};
export default RequestResetPasswordForm;
