import { useEffect, useState } from "react";
import { InputSwitch } from "../../core/ui/atoms/InputSwitch/InputSwitch";
import { ProfileSettingsRow } from "@/core/ui/molecules/ProfileSettingsRow/ProfileSettingsRow";
import { t } from "../../i18n";

import { addToast } from "../../toasts/toasts";
import { getContainer } from "../../ioc/IOCSetup";

export function ProfileVisibilitySetting() {
  const [checked, setChecked] = useState<boolean | undefined>(undefined);
  const [isUpdating, setIsUpdating] = useState(false);
  const publicProfileService = getContainer().getPublicProfileService();

  useEffect(() => {
    let ignore = false;
    const fetchProfileVisibility = async () => {
      try {
        const data = await publicProfileService.getUserProfileVisibility();
        if (!ignore) {
          setChecked(data.isProfileVisible);
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("[ProfileVisibilitySetting] Failed to fetch profile visibility", error);
      }
    };
    fetchProfileVisibility();
    return () => {
      ignore = true;
    };
  }, [publicProfileService]);

  const handleToggle = async (nextChecked: boolean) => {
    setChecked(nextChecked);
    if (isUpdating) {
      return;
    }
    setIsUpdating(true);
    try {
      await publicProfileService.updateUserProfileVisibility(nextChecked);
    } catch {
      setChecked(!nextChecked);
      addToast(
        // eslint-disable-next-line @typescript-eslint/no-empty-function -- no action on toast click
        () => {},
        t("profile.settings.saveErrorTitle", undefined, "Setting not saved"),
        t("profile.settings.saveErrorMessage", undefined, "Could not save. Please try again."),
        undefined,
        5000,
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleId = "profile-visibility-toggle";
  const helpId = "profile-visibility-help";
  const label = t("profile.settings.profileVisibilityTitle", undefined, "Public profile statistics");
  const helpText = t("profile.settings.profileVisibilityHelp", undefined, "Allow other players to see your bets and most played games");

  if (checked === undefined) {
    return;
  }

  return (
    <ProfileSettingsRow
      data-testid="visibility-settings-row"
      id={toggleId}
      helpId={helpId}
      label={label}
      helpText={helpText}
      className="compact"
    >
      <InputSwitch
        data-testid="visibility-toggle"
        id={toggleId}
        checked={checked}
        onChange={(e) => handleToggle(e.target.checked)}
        disabled={isUpdating}
        aria-label={label}
        aria-describedby={helpId}
      />
    </ProfileSettingsRow>
  );
}
