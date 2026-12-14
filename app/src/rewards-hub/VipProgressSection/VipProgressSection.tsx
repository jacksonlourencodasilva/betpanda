import { useEffect } from "react";
import { Heading } from "../../core/ui/atoms/Heading/Heading";
import { LevelProgressBar } from "../../core/ui/atoms/LevelProgressBar/LevelProgressBar";
import { Text } from "../../core/ui/atoms/Text/Text";
import { t } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { getSettings } from "../../selectors/settings-selectors";
import { getLoggedIn, getUserLevelView } from "../../selectors/user-selectors";
import { AccountCard } from "../../ui/AccountUI";
import { fetchUserLevelView } from "../../user/UserActions";
import { UserLevelIcon } from "../../userLevel/UserLevelIcon";
import "./VipProgressSection.scss";

/**
 * The player's current VIP level and progress to the next level, following the same display rules as the VIP page.
 * Fetches its own level view on mount, and renders nothing when the operator has showUserLevel off
 * or the level view has not loaded yet.
 */
export function VipProgressSection(): JSX.Element | null {
  const dispatch = useAppDispatch();
  const loggedIn = useAppSelector(getLoggedIn);
  const showUserLevel = useAppSelector(getSettings)?.showUserLevel ?? false;
  const userLevel = useAppSelector(getUserLevelView);

  useEffect(() => {
    if (loggedIn && showUserLevel) {
      dispatch(fetchUserLevelView());
    }
  }, [loggedIn, showUserLevel, dispatch]);

  // The reducer starts from an empty view, so an empty object means the level view has not loaded yet.
  if (!showUserLevel || !userLevel || Object.keys(userLevel).length === 0) {
    return null;
  }

  const { currentLevel, currentLevelName, nextLevelName, nextLevelProgressionPercentage } = userLevel;

  return (
    <section
      className="vip-progress-section"
      data-testid="vip-progress-section"
    >
      <Heading
        as="h5"
        size="2xs"
        className="vip-progress-section__title"
      >
        {t("userLevel.vipLevel", undefined, "VIP Level")}
      </Heading>
      <AccountCard className="vip-progress-section__card">
        <div className="vip-progress-section__level">
          <UserLevelIcon
            currentLevel={currentLevel ?? 0}
            wrapperClassName="vip-progress-section__icon"
          />
          <Text
            as="span"
            size="m"
            data-testid="vip-progress-section-current-level"
          >
            {t(`userLevel.name.${currentLevelName}`, undefined, currentLevelName)}
          </Text>
        </div>
        <div className="vip-progress-section__progress">
          <Text
            as="span"
            size="xs"
            className="vip-progress-section__next-label"
          >
            {nextLevelName ? t("userLevel.nextLevelTitle", undefined, "Next level") : t("userLevel.maxLevel", undefined, "Max level achieved")}
          </Text>
          <LevelProgressBar
            percentage={nextLevelProgressionPercentage ?? 0}
            data-testid="vip-progress-section-progress-bar"
          />
          {nextLevelName && (
            <div className="vip-progress-section__next">
              <UserLevelIcon
                currentLevel={currentLevel !== undefined ? currentLevel + 1 : 0}
                wrapperClassName="vip-progress-section__next-icon"
              />
              <Text
                as="span"
                size="xs"
                data-testid="vip-progress-section-next-level"
              >
                {t(`userLevel.name.${nextLevelName}`, undefined, nextLevelName)}
              </Text>
            </div>
          )}
        </div>
      </AccountCard>
    </section>
  );
}
