import { useEffect, useState, FocusEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { login } from "../user/UserActions";
import { LoginVerification, ManualLoginRequest, UserLoginPrincipal } from "../http/protocol";
import { Text } from "../core/ui/atoms/Text/Text";
import { ShowHidePassword } from "../user/ui/ShowHidePassword";
import { t } from "../i18n";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { renderCheckbox, renderPhoneNumberField } from "../user/ui/form";
import { LoginStatus } from "../http/Types";
import { BrandButton } from "./buttons/buttons";
import { normalizePhone } from "../user/ui/utils";
import { PHONE_INPUT_CLASSNAME, PHONE_INPUT_TABINDEX, setTabIndex } from "../utils/tabindex";
import { useGetQueryParamValues } from "../onboardingpage/modalview/utils";
import { PrincipalSelector } from "../onboardingpage/PrincipalSelector";

interface LoginFormProps {
  homescreen?: boolean;
  disableInputEmail?: boolean;
  disableInputPhone?: boolean;
}

// The values react-hook-form tracks for the login form.
interface LoginFormValues {
  email?: string;
  phoneNumber?: string;
  password?: string;
  principal?: UserLoginPrincipal;
  mfaVerificationCode?: string;
  generateLoginToken?: boolean;
}

// The redux-form `input` prop shape the shared renderers (`renderPhoneNumberField`, `renderCheckbox`
// in `user/ui/form.tsx`) read from. Synthesised here by the RHF `Controller` bridge so those renderers
// stay on their existing redux-form contract. `checked` is only consumed by the checkbox renderer.
interface ReduxFormInputBridge {
  name: string;
  value: string;
  checked?: boolean;
  onChange: (...event: unknown[]) => void;
  onBlur: () => void;
}

export const EMAIL_QUERY_PARAM = "email";
export const PHONE_NUMBER_QUERY_PARAM = "phoneNumber";
export const VERIFICATION_CHANNEL_PARAM = "verificationChannel";

function formatVerificationChannel(verificationChannel: LoginVerification): UserLoginPrincipal {
  switch (verificationChannel) {
    case LoginVerification.EMAIL:
      return UserLoginPrincipal.EMAIL;
    case LoginVerification.PHONE:
      return UserLoginPrincipal.PHONE_NUMBER;
    default:
      return UserLoginPrincipal.EMAIL;
  }
}

export function LoginForm({ homescreen = false, disableInputEmail = false, disableInputPhone = false }: LoginFormProps) {
  const dispatch = useAppDispatch();
  const [inputEvent, setInputEvent] = useState<string>("");

  const country = useAppSelector((state) => state.user.user?.country);
  const loginPrincipals = useAppSelector((state) => state.journey.journey?.journey?.userLoginPrincipals) ?? [];
  const status = useAppSelector((state) => state.user.user && state.user.status);
  const mfa = useAppSelector((state) => state.user.user && state.user.mfa);
  const appMode = useAppSelector((state) => state.user.appMode);

  // URL‐seed logic — read the query params once so they can seed the form's `defaultValues` below.
  const [prefilledEmail, prefilledPhoneNumber, verificationChannel] = useGetQueryParamValues([
    EMAIL_QUERY_PARAM,
    PHONE_NUMBER_QUERY_PARAM,
    VERIFICATION_CHANNEL_PARAM,
  ])();

  // Initial principal: the `verificationChannel` query param wins, else the first available login
  // principal. Mirrors the legacy redux-form mount-time seeding (previously a `change()` call in a
  // mount-once effect) without re-seeding when the journey state later changes.
  const initialPrincipal =
    verificationChannel != null
      ? formatVerificationChannel(verificationChannel as LoginVerification)
      : loginPrincipals.length > 0
        ? loginPrincipals[0]
        : undefined;

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    mode: "onChange",
    reValidateMode: "onChange",
    // Seeds the form once at mount, replacing the legacy redux-form `initialValues={{ generateLoginToken: true }}`
    // (passed through the HOC by the homescreen modal) plus the mount-once `change()` effect that seeded
    // principal / email / phoneNumber. `generateLoginToken` starts checked only on the homescreen modal
    // (the only caller that renders the "Remember me" checkbox); non-homescreen callers force it false on
    // submit regardless. Seeding via `defaultValues` removes the prior `eslint-disable react-hooks/exhaustive-deps`.
    defaultValues: {
      generateLoginToken: homescreen,
      principal: initialPrincipal,
      email: prefilledEmail ?? undefined,
      phoneNumber: prefilledPhoneNumber ?? undefined,
    },
  });

  // Live field values previously read from `state.form.login.values.*`; now sourced from RHF.
  const principal = watch("principal");
  const email = watch("email");
  const phoneNumber = watch("phoneNumber");
  const password = watch("password");

  // Form validation
  const phoneIsValid = principal === UserLoginPrincipal.PHONE_NUMBER && Boolean(phoneNumber && phoneNumber.length > 5);
  const emailIsValid = principal === UserLoginPrincipal.EMAIL && Boolean(email && email.length > 5);
  const shouldDisableSubmit = !password || !(phoneIsValid || emailIsValid) || isSubmitting;

  useEffect(() => {
    if (principal === UserLoginPrincipal.PHONE_NUMBER) {
      setTabIndex(PHONE_INPUT_CLASSNAME, PHONE_INPUT_TABINDEX);
    }
  }, [principal]);

  // Held in local state, not react-hook-form's formState.errors: a manual submit error parked there
  // gates handleSubmit before onSubmit runs, which would strand a bare re-click. Keeping it out of
  // formState means the button always re-submits; clearing it on field edit just hides the stale alert.
  const [apiError, setApiError] = useState<string>();
  const clearApiError = () => setApiError(undefined);

  const onSubmit = async (data: LoginFormValues) => {
    clearApiError();

    let req: ManualLoginRequest = {
      appMode: appMode,
      email: data.email,
      phoneNumber: data.phoneNumber,
      password: data.password,
      generateLoginToken: data.generateLoginToken,
      mfaVerificationCode: data.mfaVerificationCode != null ? parseInt("" + data.mfaVerificationCode) : undefined,
    };

    if (data.principal == UserLoginPrincipal.EMAIL) {
      delete req["phoneNumber"];
    } else {
      delete req["email"];
      req = { ...req, phoneNumber: normalizePhone(req.phoneNumber) };
    }

    if (mfa && (status == LoginStatus.MFA_VERIFICATION_REQUIRED || status == LoginStatus.MFA_VERIFICATION_ERROR)) {
      req = {
        ...req,
        mfaProvider: mfa?.provider,
        email: mfa?.username,
        password: mfa?.password,
        mfaVerificationCode: parseInt("" + data.mfaVerificationCode),
      };
    }

    // NS-1716: Investigate origin and purpose of homescreen prop — controls whether generateLoginToken is set.
    if (!homescreen) {
      req.generateLoginToken = false;
    }

    try {
      await dispatch(login(req));
    } catch (e) {
      // The message is already a translated string (or a raw axios message), so the render passes it through t() unchanged.
      const message = (e as { message?: string })?.message;
      setApiError(message ?? "");
    }
  };

  const handleFocus = (event: FocusEvent<HTMLFormElement>) => {
    setInputEvent(event.type);
  };

  return (
    <form
      className={`form login ${inputEvent === "focus" ? "login-form-focus" : ""}`}
      onSubmit={handleSubmit(onSubmit)}
      onFocus={handleFocus}
      onBlur={handleFocus}
      data-testid="login-form"
    >
      {apiError && <div className="alert alert-danger">{t(apiError)}</div>}
      {(status === LoginStatus.MFA_VERIFICATION_REQUIRED || status === LoginStatus.MFA_VERIFICATION_ERROR) && (
        <div>
          {status === LoginStatus.MFA_VERIFICATION_ERROR && <div className="alert alert-danger">{t("forms.verificationCode.error")}</div>}
          <div className="form-group">
            <Text
              as="label"
              size="s"
              htmlFor="mfaVerificationCode"
            >
              {t("forms.verificationCode.help")}
            </Text>
            <input
              id="mfaVerificationCode"
              placeholder={t("forms.verificationCode.label")}
              className="form-control"
              type="text"
              autoComplete="verificationCode"
              data-testid="login-mfa-code-input"
              {...register("mfaVerificationCode", { onChange: clearApiError })}
            />
          </div>
        </div>
      )}
      {status !== LoginStatus.MFA_VERIFICATION_REQUIRED && status !== LoginStatus.MFA_VERIFICATION_ERROR && (
        <div>
          {loginPrincipals.length > 1 && (
            <div className="form-group-container">
              <PrincipalSelector
                principals={loginPrincipals}
                principal={principal as UserLoginPrincipal}
                setPrincipal={(p) => setValue("principal", p, { shouldValidate: true })}
              />
            </div>
          )}
          {principal === UserLoginPrincipal.EMAIL && (
            <div className="form-group">
              <input
                placeholder={t("forms.username.label")}
                className="form-control"
                type="email"
                autoComplete="email"
                disabled={disableInputEmail}
                data-testid="login-email-input"
                {...register("email", { onChange: clearApiError })}
              />
            </div>
          )}
          {principal === UserLoginPrincipal.PHONE_NUMBER && (
            <Controller
              name="phoneNumber"
              control={control}
              render={({ field }) => {
                const input: ReduxFormInputBridge = {
                  name: field.name,
                  value: field.value ?? "",
                  onChange: (...event: unknown[]) => {
                    clearApiError();
                    field.onChange(...event);
                  },
                  onBlur: field.onBlur,
                };
                return renderPhoneNumberField({
                  country: country?.toLowerCase() ?? "",
                  nameOverride: "phoneNumber",
                  hideHelp: true,
                  disabled: disableInputPhone,
                  input,
                  meta: { touched: false, error: undefined },
                });
              }}
            />
          )}
          <ShowHidePassword>
            {({ show }) => (
              <input
                placeholder={t("forms.password.label")}
                className="form-control"
                type={show ? "text" : "password"}
                autoComplete="password"
                data-testid="login-password-input"
                {...register("password", { onChange: clearApiError })}
              />
            )}
          </ShowHidePassword>
        </div>
      )}
      <input
        type="hidden"
        {...register("principal")}
      />
      <BrandButton
        className={`btn btn-cta full-width ${inputEvent === "focus" ? "btn-focus" : ""}`}
        loading={isSubmitting}
        disabled={shouldDisableSubmit}
        type="submit"
        data-testid="login-submit"
      >
        {t("account.login")}
      </BrandButton>
      {homescreen && (
        <div
          className="form-group"
          style={{ alignSelf: "center", marginTop: "1rem" }}
        >
          <Controller
            name="generateLoginToken"
            control={control}
            render={({ field }) => {
              const input: ReduxFormInputBridge = {
                name: field.name,
                value: "",
                checked: !!field.value,
                onChange: field.onChange,
                onBlur: field.onBlur,
              };
              return renderCheckbox({ input, label: t("forms.rememberMe"), meta: {} });
            }}
          />
        </div>
      )}
    </form>
  );
}

export default LoginForm;
