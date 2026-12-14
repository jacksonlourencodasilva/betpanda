import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { LoginVerification, ManualLoginRequest, ReCaptchaAction, Settings } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { executeCaptcha, isReCaptchaActionEnabled } from "../../ReCaptcha";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { BrandButton } from "../../ui/buttons/buttons";
import { FormSubmissionError, verifyChannelCode } from "../UserActions";
import { HookFormTextInput } from "./HookFormTextInput";
import { isValid, number } from "./utils";

interface FormData {
  verifyEmail?: string;
  verifyPhoneNumber?: string;
}

// Field-level rule shared by both code inputs: numeric, min length 4. The "invalid" message takes
// precedence over "required" when both fail. Exported for focused unit testing (the non-numeric
// branch is unreachable through a type="number" DOM input).
export const validateCode = (value?: string): string | true => {
  let message: string | undefined;
  if (!isValid(value, 4)) {
    message = t("forms.verifyEmail.required", undefined, "Please enter the verification code");
  }
  if (!number(value)) {
    message = t("forms.verifyEmail.invalid", undefined, "The verification code must be numeric");
  }
  return message ?? true;
};

const resendEmailVerificationCode = async (principal: string, verification: LoginVerification, settings?: Settings) => {
  const us = getContainer().getUserService();

  let captchaToken: string | undefined;

  if (isReCaptchaActionEnabled(ReCaptchaAction.requestPrincipalVerification, settings)) {
    try {
      captchaToken = await executeCaptcha(ReCaptchaAction.requestPrincipalVerification, settings?.reCaptchaSettings?.siteKey);
    } catch (e) {
      throw new FormSubmissionError(t("user.invalid-registration-details"));
    }
  }

  return us.requestVerificationPrincipal(principal, verification, captchaToken);
};

export function VerifyEmailForm() {
  const dispatch = useAppDispatch();
  const manualLoginRequest = useAppSelector(({ user }) => user.manualLoginRequest);
  const settings = useAppSelector((app) => app.settings.settings);
  // userUid resolves from the user slice, then the registration slice, then a localStorage fallback
  // that covers returning users who reach verification without a populated user/registration slice.
  const userUid = useAppSelector(({ user }) => {
    const fromUser = user && user.user && user.user.userUid;
    const fromRegistration = user && user.registration && user.registration.userInfo && user.registration.userInfo.userUid;
    const derived = fromUser === undefined ? fromRegistration : fromUser;
    return derived === undefined ? (localStorage.getItem("userId") ?? undefined) : derived;
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isValid: formIsValid },
  } = useForm<FormData>({
    mode: "onChange",
    reValidateMode: "onChange",
  });

  // Form-level submit error held in local state rather than formState.errors, so it never blocks
  // react-hook-form's submit gate — a retry re-invokes onSubmit even with no field edit.
  const [apiError, setApiError] = useState<string | undefined>();
  const [showResend, setShowResend] = useState(false);
  const [resendActive, setResendActive] = useState(true);
  const [principal, setPrincipal] = useState<string | undefined>("");

  // Hide a stale submit error once the user edits a code field (cosmetic only — not a submit gate).
  useEffect(() => {
    const subscription = watch(() => setApiError(undefined));
    return () => subscription.unsubscribe();
  }, [watch]);

  useEffect(() => {
    if (manualLoginRequest && (manualLoginRequest.email || manualLoginRequest.phoneNumber)) {
      setPrincipal(manualLoginRequest.verification == LoginVerification.EMAIL ? manualLoginRequest.email : manualLoginRequest.phoneNumber);
    }

    const resendTO = setTimeout(() => {
      setShowResend(true);
    }, 30 * 1000);
    return () => clearTimeout(resendTO);
  }, [manualLoginRequest]);

  const isPhone = manualLoginRequest?.verification == LoginVerification.PHONE;
  const isEmail = manualLoginRequest?.verification == LoginVerification.EMAIL;

  const onSubmit = async (data: FormData) => {
    const code = data.verifyEmail ?? data.verifyPhoneNumber;
    try {
      await dispatch(verifyChannelCode(manualLoginRequest as ManualLoginRequest, userUid, code));
    } catch (e) {
      const message = (e as { message?: string })?.message;
      setApiError(message ?? "");
      // Reveal the resend affordance only when the submit produced a non-empty error message.
      if (message) {
        setShowResend(true);
      }
    }
  };

  return (
    <form
      className={"form"}
      onSubmit={handleSubmit(onSubmit)}
      data-testid="verify-email-form"
    >
      {apiError && <div className={"alert alert-danger"}>{apiError}</div>}
      {isEmail && (
        <HookFormTextInput<FormData>
          name="verifyEmail"
          register={register}
          errors={errors}
          options={{ validate: validateCode }}
          type="number"
          data-testid="verify-email-code-input"
          placeholder={t("forms.verifyEmail.label", undefined, "Verification Code")}
          helpText={t("forms.verifyEmail.help", undefined, "You should have received the code by email or SMS.")}
        />
      )}
      {isPhone && (
        <HookFormTextInput<FormData>
          name="verifyPhoneNumber"
          register={register}
          errors={errors}
          options={{ validate: validateCode }}
          type="number"
          data-testid="verify-phone-code-input"
          placeholder={t("forms.verifyPhoneNumber.label", undefined, "Verification Code")}
          helpText={t("forms.verifyPhoneNumber.help", undefined, "You should have received the code by email or SMS.")}
        />
      )}

      <BrandButton
        loading={isSubmitting}
        type={"submit"}
        className={"btn btn-cta full-width"}
        disabled={!formIsValid}
        data-testid="verify-email-submit"
      >
        <span>{t("account." + (isPhone ? "verifyPhoneNumber" : "verifyEmail"))}</span>
      </BrandButton>

      {showResend && (
        <div
          className={"generic-text-button-container"}
          style={{ padding: "10px 0", textAlign: "center" }}
        >
          <p id="resend-question">{t("forms.verifyEmail.resendCode.title")}</p>
          <span
            className={resendActive ? "text" : "text-disabled"}
            onClick={() => {
              if (resendActive) {
                resendEmailVerificationCode(principal ?? "", manualLoginRequest?.verification ?? LoginVerification.EMAIL, settings).then(() => {
                  setResendActive(false);
                  setTimeout(() => {
                    setResendActive(true);
                  }, 120 * 1000);
                });
              }
            }}
          >
            {resendActive ? t("forms.verifyEmail.resendCode.subTitle") : t("forms.verifyEmail.resendCode.altSubTitle")}
          </span>
        </div>
      )}
    </form>
  );
}

export default VerifyEmailForm;
