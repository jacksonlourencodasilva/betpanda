import axios from "axios";
import { useState } from "react";
import { Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { UserInfo } from "../http/protocol";
import { useAppDispatch } from "../RootReducer";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { BrandButton } from "../ui/buttons/buttons";
import { MenuCloseButton } from "../ui/navigation/Menu";
import { UserActionTypes } from "../user/UserActions";
import { HookFormTextInput } from "../user/ui/HookFormTextInput";
import { hasIllegalCharacters, isValid } from "../user/ui/utils";

interface ProfileListWithFormProps {
  value?: string;
  titleText?: string;
  className?: string;
  helpText?: string;
  helpTextForm?: string;
}

interface FormData {
  screenName: string;
  apiError?: string;
}

// Allowed screen-name length (trimmed), inclusive.
const SCREEN_NAME_MIN_LENGTH = 3;
const SCREEN_NAME_MAX_LENGTH = 25;

const requiredText = (key: string): string => {
  return t("forms.ScreenNameRequired", { label: t(key) });
};

export function ProfileListWithForm(props: ProfileListWithFormProps) {
  const [isClickedEdit, setIsClickedEdit] = useState(false);
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormData>({
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: { screenName: "" },
  });

  // Clear the form-level server error when opening or closing the modal so a stale
  // 409 alert never leaks into the next session (the form state outlives the modal).
  const toggleForm = () => {
    clearErrors("apiError");
    setIsClickedEdit((prev) => !prev);
  };

  const valueText = props.value ? props.value : t("profile.notSetYet");

  const onSubmit = async (data: FormData) => {
    const userService = getContainer().getUserService();
    try {
      const resp: UserInfo = await userService.updateUser({ screenName: data.screenName });
      dispatch({ type: UserActionTypes.USER_INFO_RESPONSE, info: resp });
      setIsClickedEdit(false);
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setError("apiError", { message: t("forms.ScreenNameAlreadyExist") });
      } else {
        // Any other failure (500, network, timeout) must not leak the raw axios/Error
        // text to the player — surface a generic translated fallback instead.
        setError("apiError", {
          message: t("forms.generic-error", undefined, "Something went wrong, please try again."),
        });
      }
    }
  };

  const apiError = errors.apiError?.message;

  return (
    <div className={"row account-page-row"}>
      <div className={"col-md-6"}>
        <label>{props.titleText}:</label>
        <span className={"help"}>{props.helpText}</span>
      </div>
      <div className={"col-md-6 right"}>
        <span
          className={"form-value clickable"}
          onClick={toggleForm}
          data-testid="profile-screen-name"
        >
          {`${valueText} `}
          <i
            className={`material-icons`}
            title={t("profile.tooltip.edit")}
          >
            edit
          </i>
        </span>
        {isClickedEdit && (
          <Modal
            show={true}
            onHide={toggleForm}
          >
            <Modal.Header>
              <h5>{t("profile.change-screenname")}</h5>
              <div
                className={"menu-close"}
                onClick={toggleForm}
                data-testid="profile-screen-name-modal-close"
              >
                <MenuCloseButton />
              </div>
            </Modal.Header>
            <Modal.Body>
              <form
                onSubmit={handleSubmit(onSubmit)}
                className={"profile-modal"}
                data-testid="profile-screen-name-modal-form"
              >
                <HookFormTextInput<FormData>
                  name="screenName"
                  register={register}
                  errors={errors}
                  options={{
                    // Reject illegal special characters (same rule as the setup screen-name form)
                    // alongside length, so a bad name is caught client-side instead of bouncing
                    // off the backend as a generic 400.
                    validate: (value) =>
                      (isValid(value, SCREEN_NAME_MIN_LENGTH, SCREEN_NAME_MAX_LENGTH) && !hasIllegalCharacters(value)) || requiredText("screenName"),
                    // Editing the field clears any prior 409 server error — this both
                    // hides the stale alert and unblocks re-submission (a manual setError
                    // sits in formState.errors and otherwise makes handleSubmit a no-op).
                    onChange: () => clearErrors("apiError"),
                  }}
                  type="text"
                  placeholder={valueText}
                  autoFocus={true}
                  hideHelp={true}
                  data-testid="profile-screen-name-input"
                />
                <span className={`help`}>{apiError ? apiError : props.helpTextForm}</span>
                {apiError && <div className="alert alert-danger">{apiError}</div>}
                <BrandButton
                  onClick={toggleForm}
                  type={"button"}
                  className={"btn btn-secondary-popup"}
                  data-testid="profile-screen-name-cancel"
                >
                  {t("common.cancel")}
                </BrandButton>
                <BrandButton
                  loading={isSubmitting}
                  // Disable while pristine or while the field is invalid, so the button agrees
                  // with the inline warning. Keyed on the field error (not overall form validity)
                  // so a server apiError like a 409 leaves Save clickable for a retry.
                  disabled={!isDirty || Boolean(errors.screenName)}
                  type={"submit"}
                  className={"btn btn-cta"}
                  data-testid="profile-screen-name-save"
                >
                  {t("profile.saveButtonLabel")}
                </BrandButton>
              </form>
            </Modal.Body>
          </Modal>
        )}
      </div>
    </div>
  );
}

export default ProfileListWithForm;
