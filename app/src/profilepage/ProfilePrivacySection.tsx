import { t } from "../i18n";
import { ProfilePreviewSetting } from "../user/ui/ProfilePreviewSetting";
import { ProfileVisibilitySetting } from "../user/ui/ProfileVisibilitySetting";

export function ProfilePrivacySection(): JSX.Element {
  return (
    <>
      <h4 className="section">
        <i className="material-icons">visibility</i>
        {t("profile.privacyTitle")}
      </h4>
      <ProfilePreviewSetting />
      <ProfileVisibilitySetting />
    </>
  );
}
