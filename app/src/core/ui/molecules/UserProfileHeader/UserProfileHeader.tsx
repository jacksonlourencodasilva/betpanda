import { PlayerProfile } from "../../../../http/protocol";
import { UserLevelIcon } from "../../../../userLevel/UserLevelIcon";
import { LevelProgressBar } from "../../atoms/LevelProgressBar/LevelProgressBar";
import { t } from "../../../../i18n";
import { formatDate } from "../../../../user/ui/utils";
import "./UserProfileHeader.scss";

/** Props for the header; reuses API shape so callers can pass profile data directly. */
export type UserProfileHeaderProps = Pick<PlayerProfile, "screenName" | "userUid" | "joinDate"> & {
  /** Index into levelIcons for the current level */
  currentLevel?: number;
  nextLevelProgressionPercentage?: number;
  /** Test ID for QA automation */
  "data-testid": string;
};

export function UserProfileHeader({
  screenName,
  userUid,
  joinDate,
  currentLevel,
  nextLevelProgressionPercentage,
  "data-testid": dataTestId,
}: UserProfileHeaderProps) {
  const formattedJoinDate = joinDate
    ? formatDate(new Date(joinDate), { locale: "en-GB", showDay: true, showMonth: true, yearFormat: "numeric", placeholder: "N/A" })
    : null;

  return (
    <div
      className="user-profile-header"
      data-testid={dataTestId}
    >
      <div className="user-profile-header__content">
        {currentLevel != null && (
          <figure className="user-profile-header__figure">
            <UserLevelIcon currentLevel={currentLevel} />
          </figure>
        )}
        <div className="user-profile-header__user-info">
          <div className="user-profile-header__name-container">
            {screenName && <span className="user-profile-header__username">{screenName}</span>}
            {userUid && <span className="user-profile-header__user-uid">{userUid}</span>}
          </div>
          {joinDate && <span>{t("user.join-date", { date: formattedJoinDate, interpolation: { escapeValue: false } }, `Joined ${formattedJoinDate}`)}</span>}
        </div>
      </div>
      {nextLevelProgressionPercentage != null && (
        <LevelProgressBar
          percentage={nextLevelProgressionPercentage}
          data-testid={`${dataTestId}-level-progress-bar`}
        />
      )}
    </div>
  );
}
