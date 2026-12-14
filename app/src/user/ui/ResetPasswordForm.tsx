import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useHistory } from "react-router";

import { ResetPasswordRequest, UserLoginPrincipal } from "../../http/protocol";
import { t } from "../../i18n";
import { usePasswordPolicy } from "../../core/hooks/usePasswordPolicy";
import { useAppDispatch } from "../../RootReducer";
import { BrandButton } from "../../ui/buttons/buttons";
import { resetPassword } from "../UserActions";
import { HookFormTextInput } from "./HookFormTextInput";
import { PasswordRequirements } from "./PasswordRequirements";
import { DEFAULT_PASSWORD_MAX_LENGTH, DEFAULT_PASSWORD_MIN_LENGTH, isPasswordValid, missingCompositionRule, passwordViolationMessage } from "./utils";

interface ResetPasswordFormProps {
  params: { address: string; token: string };
}

interface FormData {
  code: string;
  password: string;
  repeatPassword: string;
}

// Pure builder for the reset-password request: derives the login principal (phone vs email) from
// the address, decodes the address, and whitespace-strips the code (from the field, else the token).
const buildResetRequest = (data: FormData, params: { address: string; token: string }): ResetPasswordRequest => {
  const resetPasswordCode = (data.code ? data.code : params.token).replace(/\s/g, "");
  const address = decodeURIComponent(params.address);
  const principal = address.match(/^\+[0-9]+$/) ? UserLoginPrincipal.PHONE_NUMBER : UserLoginPrincipal.EMAIL;
  return { newPassword: data.password, principal: principal, address: address, resetPasswordCode: resetPasswordCode };
};

export function ResetPasswordForm(props: ResetPasswordFormProps) {
  const history = useHistory();
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    mode: "onChange",
    reValidateMode: "onChange",
  });

  // Form-level submit error held in local state rather than formState.errors, so it never blocks
  // react-hook-form's submit gate — a retry re-invokes onSubmit even with no field edit.
  const [apiError, setApiError] = useState<string | undefined>();

  // The server owns the policy; mirror its length bounds and required character classes into the live
  // validator. Lengths fall back to the defaults, and no class is required, until the fetch lands or
  // when the container is not wired, so the form still validates without blocking on a guess.
  const policy = usePasswordPolicy();
  const minLength = policy?.minLength ?? DEFAULT_PASSWORD_MIN_LENGTH;
  const maxLength = policy?.maxLength ?? DEFAULT_PASSWORD_MAX_LENGTH;
  const composition = policy?.composition;
  const password = watch("password") ?? "";

  // Length and the not-an-email check are reported ahead of a missing character class, the order the
  // server checks in, so the form and a server refusal name the same problem.
  const validatePassword = (value: string): true | string => {
    if (!isPasswordValid(value, minLength, maxLength)) {
      return t("forms.password.length", { minLength }, "Must be at least {{minLength}} characters and not be your email address.");
    }
    return passwordViolationMessage(missingCompositionRule(value, composition)) ?? true;
  };

  // Preserve the legacy guard: an empty address means we were reached without a valid reset link.
  useEffect(() => {
    if (!props.params.address) {
      history.push("/");
    }
  }, [props.params.address, history]);

  // Hide a stale submit error once the user edits a field (cosmetic only — not a submit gate).
  useEffect(() => {
    const subscription = watch(() => setApiError(undefined));
    return () => subscription.unsubscribe();
  }, [watch]);

  const onSubmit = async (data: FormData) => {
    try {
      await dispatch(resetPassword(buildResetRequest(data, props.params)));
    } catch (e) {
      const message = (e as { message?: string })?.message;
      setApiError(message ?? t("forms.resetPassword.error", undefined, "Something went wrong, please try again later."));
    }
  };

  return (
    <form
      id="registerForm"
      className="form register-form"
      onSubmit={handleSubmit(onSubmit)}
      data-testid="reset-password-form"
    >
      {apiError && <div className="alert alert-danger">{apiError}</div>}

      {!props.params.token && (
        <HookFormTextInput<FormData>
          name="code"
          register={register}
          errors={errors}
          type="text"
          autoComplete="new-password"
          placeholder={t("forms.code.label", undefined, "Verification Code")}
          helpText={t("forms.code.help", undefined, "You should have received the code by email or SMS.")}
          data-testid="reset-password-code-input"
        />
      )}

      <HookFormTextInput<FormData>
        name="password"
        register={register}
        errors={errors}
        options={{ validate: validatePassword }}
        type="password"
        showPasswordToggle={true}
        autoComplete="new-password"
        placeholder={t("forms.password.label", undefined, "Password")}
        helpText={t("forms.password.help", undefined, "")}
        data-testid="reset-password-password-input"
      />

      <PasswordRequirements
        value={password}
        minLength={minLength}
        composition={composition}
      />

      <HookFormTextInput<FormData>
        name="repeatPassword"
        register={register}
        errors={errors}
        options={{
          validate: (value, values) => (!!value && value === values.password) || t("forms.repeatPassword.equal", undefined, "The passwords are not the same"),
        }}
        type="password"
        showPasswordToggle={true}
        autoComplete="new-password"
        placeholder={t("forms.repeatPassword.label", undefined, "Repeat password")}
        helpText={t("forms.repeatPassword.help", undefined, "")}
        data-testid="reset-password-repeat-input"
      />

      <BrandButton
        type={"submit"}
        loading={isSubmitting}
        className={"btn btn-cta full-width"}
        data-testid="reset-password-submit"
      >
        {t("account.resetPassword", undefined, "Reset Password")}
      </BrandButton>
    </form>
  );
}

export default ResetPasswordForm;
