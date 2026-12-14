import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AnyAction } from "redux";
import { ThunkDispatch } from "redux-thunk";
import { ProfileSettingsRow } from "@/core/ui/molecules/ProfileSettingsRow/ProfileSettingsRow";
import { t } from "../../i18n";
import { AppState } from "../../RootReducer";
import { addToast } from "../../toasts/toasts";
import { updateUserDetails } from "../UserActions";
import { InputSwitch } from "../../core/ui/atoms/InputSwitch/InputSwitch";

const RECEIVE_PROMO_ATTRIBUTE_KEY = "receivePromoCommunication";

export function ProfileReceivePromoSetting() {
  const defValue = useSelector((app: AppState) => app.user.user?.attributes?.[RECEIVE_PROMO_ATTRIBUTE_KEY]);
  const [checked, setChecked] = useState(defValue === "true");
  const dispatch = useDispatch<ThunkDispatch<AppState, unknown, AnyAction>>();

  const handleToggle = () => {
    const nextChecked = !checked;
    setChecked(nextChecked);
    dispatch(
      updateUserDetails({
        [RECEIVE_PROMO_ATTRIBUTE_KEY]: nextChecked ? "true" : "false",
      }),
    )?.catch(() => {
      setChecked(!nextChecked);
      addToast(
        // eslint-disable-next-line @typescript-eslint/no-empty-function -- no action on toast click
        () => {},
        t("profile.settings.saveErrorTitle", undefined, "Setting not saved"),
        t("profile.settings.saveErrorMessage", undefined, "Could not save. Please try again."),
        undefined,
        5000,
      );
    });
  };

  const toggleId = "receive-promo-communication";
  const helpId = "receive-promo-communication-help";
  const label = t("forms.attributes.receivePromoCommunication.title");
  const helpText = t("forms.attributes.receivePromoCommunication.label");

  return (
    <ProfileSettingsRow
      data-testid="promo-settings-row"
      id={toggleId}
      helpId={helpId}
      label={label}
      helpText={helpText}
      className="compact"
    >
      <InputSwitch
        data-testid="promo-toggle"
        id={toggleId}
        checked={checked}
        onChange={handleToggle}
        aria-label={label}
        aria-describedby={helpId}
      />
    </ProfileSettingsRow>
  );
}
