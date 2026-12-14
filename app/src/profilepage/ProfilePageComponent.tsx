import * as React from "react";
import "./styles/ProfilePageComponent.scss";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import DEFAULT_AVATAR from "../assets/profile_icon.svg";
import { MultiFactorAuthProvider, MultiFactorAuthStatus, Settings, UserInfo } from "../http/protocol";
import { t } from "../i18n";
import { AppState } from "../RootReducer";
import { journeyHasReceivePromo } from "../selectors/user-selectors";
import NotificationsComponent from "../ui/notifications/NotificationsComponent";
import ProfilePreferCurrencyForm from "../user/ui/ProfilePreferCurrencyForm";
import { ProfileReceivePromoSetting } from "../user/ui/ProfileReceivePromoSetting";
import { ProfilePrivacySection } from "./ProfilePrivacySection";
import ProfileListWithForm from "./ProfileListWithForm";
import ProfileMetamapComponent from "./ProfileMetamapComponent";
import TokenListComponent from "./TokenListComponent";
import { shouldShowFiatValue } from "../user/ui/utils";
import { useFeatureFlag, FeatureFlags } from "../core/feature-flags/FeatureFlagContext";

interface Props {
  settings: Settings;
  user?: UserInfo;
  animate: boolean;
  goBack: () => void;
  minWithdrawValid: boolean;
}

const Avatar = (props: { settings: Settings; user?: UserInfo }) => {
  let url = DEFAULT_AVATAR;
  try {
    if (props.settings.pokerEnabled) {
      if (props.user?.avatarUrl) {
        url = props.user.avatarUrl;
        return (
          <>
            <img
              className={"profileAvatar"}
              src={url}
              alt={"Profile avatar"}
              style={{ background: `url(${url}) no-repeat`, backgroundSize: "cover" }}
            />
          </>
        );
      }
    }
  } catch (e) {
    e;
  }

  return (
    <div className={"default-avatar"}>
      <i className={"material-icons"}>account_circle</i>
    </div>
  );
};

const ProfilePageComponent: React.FC<Props> = ({ user, settings }) => {
  const ua = (user && user.attributes) || {};
  const screenName = user?.attributes?.screenName;
  const reqAtrs = settings.requiredUserAttributes ?? [];
  const showReceivePromoSettings = useSelector((app: AppState) => journeyHasReceivePromo(app));
  const isPublicProfileEnabled = useFeatureFlag(FeatureFlags.PUBLIC_PROFILE);

  const ord = (o: number | undefined) => o ?? Number.MAX_VALUE;
  reqAtrs.sort((a1, a2) => ord(a1.ordinal) - ord(a2.ordinal));
  const reqAtrComps = reqAtrs
    .filter((a) => a.nameTranslationKey)
    .filter((a) => a.attributeKey && ua[a.attributeKey])
    .map((a) => {
      return (
        <div
          key={"attribute-" + a.attributeKey}
          className={"row account-page-row"}
        >
          <div className={"col-md-6"}>
            <label>{t(a.nameTranslationKey ?? "")}:</label>
            {a.descriptionTranslationKey && <span className={"help"}>{t(a.descriptionTranslationKey)}</span>}
          </div>
          <div className={"col-md-6 right"}>
            <span className={"form-value"}>{a.attributeKey && ua[a.attributeKey]}</span>
          </div>
        </div>
      );
    });

  return (
    <div className={"content-padding"}>
      <div
        className={"avatar-container"}
        data-testid="profile-avatar"
      >
        <Avatar
          settings={settings}
          user={user}
        />
        {settings.pokerEnabled && !user?.avatarUrl && <span className={"help"}>{t("profile.changeAvatarText")}</span>}
      </div>

      <div className="profile-page-title-and-status-container">
        <h3 className={"section"}>
          <i className={"material-icons"}>account_circle</i> {t("profile.userDetailsTitle")}
        </h3>
        {settings.matiEnabled && <ProfileMetamapComponent />}
      </div>

      {user?.email && (
        <div className={"row account-page-row"}>
          <div className={"col-md-6"}>
            <label className={"itemTitle"}>{t("forms.email.label")}:</label>
          </div>
          <div className={"col-md-6 right"}>
            <span
              className={"form-value"}
              data-testid="profile-email"
            >
              {user && user.email}
            </span>
          </div>
        </div>
      )}

      {user?.phoneNumber && (
        <div className={"row account-page-row"}>
          <div className={"col-md-6"}>
            <label className={"itemTitle"}>{t("forms.phoneNumber.label")}:</label>
          </div>
          <div className={"col-md-6 right"}>
            <span
              className={"form-value"}
              data-testid="profile-phone"
            >
              {user && user.phoneNumber}
            </span>
          </div>
        </div>
      )}

      <div className={"row account-page-row"}>
        <div className={"col-md-6"}>
          <label>{t("profile.userIdTitle")}:</label>
        </div>
        <div className={"col-md-6 right"}>
          <span
            className={"form-value"}
            data-testid="profile-user-id"
          >
            {user && user.userUid}
          </span>
        </div>
      </div>

      {reqAtrComps}

      <ProfileListWithForm
        value={screenName ?? ""}
        titleText={t("profile.pokerScreenNameTitle")}
        className={"screenName"}
        helpText={t("forms.screenName.help")}
        helpTextForm={t("profile.screenNameFormHelpText")}
      />

      {settings.mfaEnabled && (
        <>
          <h4 className={"section"}>
            <i className={`material-icons`}>lock</i> {t("profile.securityTitle")}
          </h4>

          <div
            className={`row account-page-row`}
            data-testid="profile-mfa-section"
          >
            <div className={"col-md-6"}>
              <label>{t("profile.security.mfaTitle")}:</label>
              <span className={"help"}>{t("profile.security.mfaDescription")}</span>
            </div>
            <div className={"col-md-6 right"}>
              {user && user.mfaStatus == MultiFactorAuthStatus.ENABLED && (
                <span>
                  {user.mfaProvider == MultiFactorAuthProvider.EMAIL && <span>{t("mfa.type.email")}</span>}
                  {user.mfaProvider == MultiFactorAuthProvider.OTP && <span>{t("mfa.type.app")}</span>}
                </span>
              )}
              {!user ||
                (user.mfaStatus != MultiFactorAuthStatus.ENABLED && (
                  <Link
                    to={"/profile/2fa"}
                    className={"btn btn-primary small activate2fa"}
                    data-testid="profile-activate-2fa"
                  >
                    {t("profile.security.activateMfa")}
                  </Link>
                ))}
            </div>
          </div>
        </>
      )}
      <h4 className={"section"}>
        <i className={`material-icons`}>settings</i> {t("profile.settingTitle")}
      </h4>
      {showReceivePromoSettings && <ProfileReceivePromoSetting />}
      <NotificationsComponent />
      {user && user.attributes && (
        <ProfilePreferCurrencyForm
          initialValues={{
            preferredCurrency: ua.preferredCurrency,
            preferredCashbackCurrency: ua.preferredCashbackCurrency,
            preferredFiatExchangeCurrency: ua.preferredFiatExchangeCurrency,
            displayFiatExchangeIfAvailable: shouldShowFiatValue(ua, settings),
          }}
          requiredAttributes={settings.requiredUserAttributes}
        />
      )}

      {isPublicProfileEnabled && <ProfilePrivacySection />}
      <TokenListComponent />
    </div>
  );
};

export default ProfilePageComponent;
