import { useSelector } from "react-redux";
import { useHistory } from "react-router";
import { t } from "../../i18n";
import { AppState } from "../../RootReducer";
import { getUserUid } from "../../selectors/user-selectors";
import { PARAM_USER_UID, PARAM_PREVIEW } from "../../onboardingpage/modalview/modals/PublicProfileModal";
import { PATH } from "../../onboardingpage/modalview/UserModalController";

export function ProfilePreviewSetting() {
  const history = useHistory();
  const userUid = useSelector((app: AppState) => getUserUid(app));

  const handlePreviewClick = () => {
    const currentParams = new URLSearchParams(history.location.search);
    currentParams.set("type", PATH.PUBLIC_PROFILE);
    currentParams.set(PARAM_USER_UID, String(userUid));
    currentParams.set(PARAM_PREVIEW, "true");
    history.push({ search: currentParams.toString() });
  };

  return (
    <div className="row account-page-row">
      <div className="col-md-6">
        <label>{t("profile.settings.previewProfile", undefined, "Preview profile")}:</label>
        <span className="help">{t("profile.settings.previewProfileHelp", undefined, "Preview how your profile appears to other users")}</span>
      </div>
      <div className="col-md-6 right">
        <button
          type="button"
          className="btn btn-primary small"
          onClick={handlePreviewClick}
          data-testid="profile-preview-btn"
        >
          {t("profile.settings.previewButton", undefined, "Preview")}
        </button>
      </div>
    </div>
  );
}
