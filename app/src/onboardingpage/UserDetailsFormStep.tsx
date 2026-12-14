import { useEffect, useRef, useState, ChangeEvent } from "react";
import { FormProvider, useForm, UseFormRegister, UseFormSetValue, UseFormWatch, FieldErrors } from "react-hook-form";
import { t } from "../i18n";
import { FormStep, InputType, RegistrationRequest, UserAttributeDefinition, UserInput, UserLoginPrincipal, UserPrimaryField } from "../http/protocol";
import { Heading } from "../core/ui/atoms/Heading/Heading";
import { Text } from "../core/ui/atoms/Text/Text";
import { BrandLink } from "../ui/buttons/buttons";
import { PHONE_REGEX } from "../user/ui/form";
import { UserDetailsCountrySelect } from "./inputs/UserDetailsCountrySelect";
import { UserDetailsDateInput } from "./inputs/UserDetailsDateInput";
import { UserDetailsSelectInput } from "./inputs/UserDetailsSelectInput";
import { UserDetailsCheckbox } from "./inputs/UserDetailsCheckbox";
import { UserDetailsPhoneInput } from "./inputs/UserDetailsPhoneInput";
import { UserDetailsPasswordInput } from "./inputs/UserDetailsPasswordInput";
import { UserDetailsPromoCodeInput } from "./inputs/UserDetailsPromoCodeInput";
import { UserDetailsTextInput } from "./inputs/UserDetailsTextInput";
import { StepIndicator } from "./StepIndicator";
import { PrincipalSelector } from "./PrincipalSelector";
import { SubmitOrNextButton } from "./SubmitOrNextButton";
import { EMAIL_VALIDATION_OPTIONS, getRepeatedInputName, PASSWORD_VALIDATION_OPTIONS, toRegisterOptions, toSelectOptions } from "./user-utils";
import { isPwaInstalled } from "../utils/isPwa";

function TermsLink() {
  if (isPwaInstalled()) {
    return (
      <BrandLink
        to={"/info/terms"}
        className={"form-link"}
      >
        {t("terms-link")}
      </BrandLink>
    );
  }
  return (
    <a
      target={"_blank"}
      rel={"noreferrer noopener"}
      className={"form-link"}
      href={"/info/terms"}
    >
      {t("terms-link")}
    </a>
  );
}

export function createInput(
  currentLoginPrincipal: UserLoginPrincipal,
  input: UserInput,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: UseFormRegister<any>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errors: FieldErrors<any>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  watch: UseFormWatch<any>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setValue: UseFormSetValue<any>,
  attribute?: UserAttributeDefinition,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleFocus?: any,
  repeat?: boolean,
) {
  const key = attribute?.attributeKey;
  let name: string | undefined = attribute ? "attributes." + key : input.field;
  let originalName = undefined;

  if (!name) {
    return <></>;
  }

  if (repeat) {
    originalName = name;
    name = getRepeatedInputName(name);
  }

  switch (input.type) {
    case InputType.LOGIN_PRINCIPAL:
      if (currentLoginPrincipal == UserLoginPrincipal.EMAIL) {
        return (
          <UserDetailsTextInput
            onFocus={handleFocus}
            input={input}
            name={UserPrimaryField.email}
            register={register}
            errors={errors}
            options={EMAIL_VALIDATION_OPTIONS}
            type={UserPrimaryField.email}
          />
        );
      } else {
        return (
          <UserDetailsPhoneInput
            handleFocus={handleFocus}
            input={input}
            setValue={setValue}
            name={UserPrimaryField.phoneNumber}
            register={register}
            errors={errors}
            options={{ required: true, pattern: PHONE_REGEX }}
          />
        );
      }
    case InputType.ACCEPT_TERMS:
      return (
        <UserDetailsCheckbox
          input={input}
          name={name}
          register={register}
          errors={errors}
          options={{ required: true }}
          link={<TermsLink />}
        />
      );
    case InputType.CHECKBOX:
      return (
        <UserDetailsCheckbox
          input={input}
          name={name}
          register={register}
          errors={errors}
        />
      );
    case InputType.CHECKBOX_CHECKED:
      return (
        <UserDetailsCheckbox
          input={input}
          name={name}
          register={register}
          errors={errors}
          defaultChecked
          setValue={setValue}
        />
      );
    case InputType.AUTO_ACCEPT_TERMS:
      return (
        <Text
          size="s"
          as="div"
          className={"auto-accept-terms"}
        >
          {t("forms.acceptTerms")}
        </Text>
      );
    case InputType.EMAIL:
      return (
        <UserDetailsTextInput
          onFocus={handleFocus}
          input={input}
          name={name}
          register={register}
          errors={errors}
          options={EMAIL_VALIDATION_OPTIONS}
          type={UserPrimaryField.email}
        />
      );
    case InputType.PASSWORD:
      return (
        <UserDetailsPasswordInput
          handleFocus={handleFocus}
          input={input}
          name={name}
          register={register}
          errors={errors}
          watch={watch}
          options={PASSWORD_VALIDATION_OPTIONS}
          repeat={originalName}
        />
      );
    case InputType.PROMO_CODE:
      return (
        <UserDetailsPromoCodeInput
          handleFocus={handleFocus}
          input={input}
          name={name}
          register={register}
          errors={errors}
        />
      );
    case InputType.PHONE:
      return (
        <UserDetailsPhoneInput
          handleFocus={handleFocus}
          input={input}
          setValue={setValue}
          name={name}
          register={register}
          errors={errors}
          options={{ required: input.required, pattern: PHONE_REGEX }}
        />
      );
    case InputType.COUNTRY:
      return (
        <UserDetailsCountrySelect
          input={input}
          name={name}
          register={register}
          errors={errors}
          options={toRegisterOptions(input, attribute)}
        />
      );
    case InputType.DATE_OF_BIRTH:
      return (
        <UserDetailsDateInput
          input={input}
          setValue={setValue}
          name={name}
          register={register}
          errors={errors}
          options={toRegisterOptions(input, attribute)}
          minAge={input.minAge ?? 18}
        />
      );
    default:
      if (attribute?.options && attribute.options.trim().length > 0) {
        return (
          <UserDetailsSelectInput
            input={input}
            name={name}
            register={register}
            errors={errors}
            setValue={setValue}
            options={toSelectOptions(input, attribute)}
            attributeOptions={attribute.options}
          />
        );
      } else {
        return (
          <UserDetailsTextInput
            onFocus={handleFocus}
            input={input}
            name={name}
            register={register}
            errors={errors}
            options={toRegisterOptions(input, attribute)}
          />
        );
      }
  }
}

export interface SubmissionError {
  message?: string;
  field?: string;
}
type HTMLInputEvent = ChangeEvent<HTMLInputElement>;
export interface FormStepResult {
  valid?: boolean;
  data: RegistrationRequest;
}

export function UserDetailsFormStep(props: {
  step: FormStep;
  stepState?: RegistrationRequest;
  loginPrincipals: UserLoginPrincipal[];
  principal: UserLoginPrincipal;
  setPrincipal: (l: UserLoginPrincipal) => void;
  inputFilter: (i: UserInput) => boolean;
  stepIndex: number;
  nrOfSteps: number;
  next: (result: FormStepResult, goToIndex?: number) => Promise<void> | void;
  submitError: SubmissionError;
  submitting?: boolean;
  getAttribute: (key?: string) => UserAttributeDefinition | undefined;
  allValid: boolean;
}) {
  const methods = useForm({
    defaultValues: props.stepState,
    reValidateMode: "onChange",
    mode: "onTouched",
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue,
    setFocus,
    setError,
  } = methods;
  const [inputEvent, setInputEvent] = useState<string>("");
  const index = props.stepIndex;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (props.submitError.field) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setError(props.submitError.field as any, { message: props.submitError.message });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setFocus(props.submitError.field as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.submitError.message, props.submitError.field]);

  const handleFocus = (event: HTMLInputEvent) => {
    setInputEvent(event.type);
  };

  const onSubmit = (data: RegistrationRequest, event?: React.BaseSyntheticEvent) => {
    //detail is the step index to go to
    props.next({ valid: isValid, data: data }, (event?.nativeEvent as CustomEvent)?.detail);
  };

  const onError = (errors: FieldErrors<RegistrationRequest>, event?: React.BaseSyntheticEvent) => {
    props.next({ valid: isValid, data: watch() }, (event?.nativeEvent as CustomEvent)?.detail);
  };

  const setPrincipal = (p: UserLoginPrincipal) => {
    if (p == UserLoginPrincipal.EMAIL) {
      setValue("phoneNumber", "");
    } else {
      setValue("email", "");
    }

    props.setPrincipal(p);
  };

  const selectStep = (step: number) => {
    //need to store the state when clicking on step number
    const event = new CustomEvent("submit", { detail: step, bubbles: true, cancelable: true });

    formRef.current?.dispatchEvent(event);
  };

  const submitCallback = handleSubmit(onSubmit, onError);

  return (
    <FormProvider {...methods}>
      {props.nrOfSteps > 1 && (
        <StepIndicator
          selectStep={(step) => selectStep(step)}
          nrOfSteps={props.nrOfSteps ?? 0}
          currentStep={props.stepIndex}
        />
      )}
      <form
        ref={formRef}
        onSubmit={submitCallback}
        className={`form register-form ${inputEvent == "focus" ? "register-form-focus" : ""}`}
      >
        <div
          className={"step-container " + "step-" + (index + 1)}
          key={index}
        >
          {props.step?.groups?.map((g, index) => (
            <div
              className="user-input-group"
              key={"group-" + index}
            >
              {g.translationKey && (
                <Heading
                  size="xs"
                  as="h4"
                  className={"user-input-group-title"}
                >
                  {t(g.translationKey)}
                </Heading>
              )}
              {g.inputs?.filter(props.inputFilter).map((input, index) => {
                return (
                  <div
                    className={"form-group-container"}
                    key={index}
                  >
                    {props.loginPrincipals.length > 1 && input.type == InputType.LOGIN_PRINCIPAL && (
                      <PrincipalSelector
                        principals={props.loginPrincipals}
                        principal={props.principal}
                        setPrincipal={setPrincipal}
                      />
                    )}
                    {createInput(props.principal, input, register, errors, watch, setValue, props.getAttribute(input.userAttributeKey), handleFocus)}
                    {input.repeatInput &&
                      createInput(props.principal, input, register, errors, watch, setValue, props.getAttribute(input.userAttributeKey), true)}
                  </div>
                );
              })}
            </div>
          ))}
          <SubmitOrNextButton
            className={inputEvent == "focus" ? "btn-focus" : ""}
            nrOfSteps={props.nrOfSteps}
            allValid={props.allValid}
            submitError={props.submitError}
            submitting={props.submitting}
            isValid={isValid}
            stepIndex={props.stepIndex}
          />
        </div>
      </form>
    </FormProvider>
  );
}
