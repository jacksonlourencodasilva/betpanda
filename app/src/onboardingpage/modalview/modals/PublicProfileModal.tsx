import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router";
import { Modal } from "react-bootstrap";
import { removeModalSearchParams, useClickOutside } from "../utils";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { PlayerProfile, PlayerProfileTopGame } from "../../../http/protocol";
import Loader from "../../../layout/Loader";
import { ProfileGameThumbnail } from "../components/ProfileGameThumbnail";
import { AppState } from "../../../RootReducer";
import { getUserUid } from "../../../selectors/user-selectors";
import { UserProfileHeader } from "../../../core/ui/molecules/UserProfileHeader/UserProfileHeader";
import { Icon } from "../../../core/ui/atoms/Icon/Icon";
import MetricValue from "../../../core/ui/atoms/MetricValue/MetricValue";
import ModalHeader from "../../../core/ui/molecules/ModalHeader/ModalHeader";
import "../styles/PublicProfileModal.scss";

export const PARAM_USER_UID = "useruid";
export const PARAM_PREVIEW = "preview";

const PREVIEW_PERIOD_DAYS = 90;

export function PublicProfileModal() {
  const modalRef = useRef(null);
  const history = useHistory();
  const location = useLocation();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const paramUserUid = searchParams.get(PARAM_USER_UID);
  const isPreview = searchParams.get(PARAM_PREVIEW) === "true";

  const publicProfileService = getContainer().getPublicProfileService();

  const loggedinUserUid = useSelector((app: AppState) => getUserUid(app));
  const isOwnProfile = loggedinUserUid === profile?.userUid;

  // Check if user has no statistics: no bets, no wager, and no top games
  const hasNoBets = (profile?.totalBetCount ?? 0) === 0;
  const hasNoWager = (profile?.totalWagerEur ?? 0) === 0;
  const hasNoTopGames = !profile?.topGames || profile.topGames.length === 0;
  const hasNoStatistics = hasNoBets && hasNoWager && hasNoTopGames;

  // Preview mode bypasses the visibility check so the user can see their own stats
  const canViewStatistics = profile?.isProfileVisible || (isPreview && isOwnProfile);

  // Manually clear params instead of setModalPath because useruid is not part of the shared MODAL_PARAMS
  const handleClose = () => {
    const currentParams = new URLSearchParams(history.location.search);
    currentParams.delete(PARAM_USER_UID);
    currentParams.delete(PARAM_PREVIEW);
    removeModalSearchParams(currentParams);
    history.push({ search: currentParams.toString() });
  };

  useClickOutside(modalRef, handleClose);

  useEffect(() => {
    if (!paramUserUid || !loggedinUserUid) {
      setError(true);
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      setError(false);
      try {
        const profileOptions = isPreview ? { previewMode: true, periodDays: PREVIEW_PERIOD_DAYS } : undefined;
        const data = await publicProfileService.getPublicProfile(paramUserUid, profileOptions);
        setProfile(data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();

    return () => {
      setProfile(null);
    };
  }, [paramUserUid, isPreview, publicProfileService, loggedinUserUid]);

  return (
    <div
      ref={modalRef}
      className="modal-wrapper public-profile-modal"
    >
      <section className="modal-container">
        <ModalHeader
          data-testid="public-profile-modal-header"
          icon="profile"
          title={
            isOwnProfile ? t("profile.public-profile.preview-title", undefined, "Profile preview") : t("profile.public-profile.title", undefined, "User info")
          }
          onClick={handleClose}
        />
        <Modal.Body className="public-profile-modal__body">
          {loading && (
            <div className="public-profile-modal__loading">
              <Loader />
            </div>
          )}

          {error && (
            <p className="public-profile-modal--error">
              {loggedinUserUid
                ? t("profile.public-profile.error", undefined, "Unable to load profile")
                : t("profile.public-profile.error-logged-out", undefined, "Login to view user profile")}
            </p>
          )}

          {!loading && !error && profile && (
            <div className="public-profile-modal__content">
              <UserProfileHeader
                data-testid="public-profile-user-header"
                screenName={profile?.screenName ?? ""}
                userUid={profile?.userUid ?? ""}
                joinDate={profile?.joinDate}
                currentLevel={profile?.userLevelView?.currentLevel}
                nextLevelProgressionPercentage={profile?.userLevelView?.nextLevelProgressionPercentage}
              />

              {canViewStatistics && !hasNoStatistics && (
                <>
                  <div
                    className="public-profile-modal__metrics"
                    data-testid="public-profile-metrics"
                  >
                    <MetricValue
                      data-testid="public-profile-casino-bets"
                      label={t("profile.public-profile.metrics.casino-bets", undefined, "Casino bets")}
                      value={`${Math.round(profile?.totalBetCount ?? 0)}`}
                    />
                    <MetricValue
                      data-testid="public-profile-wagered"
                      label={t("profile.public-profile.metrics.wagered", undefined, "Wagered")}
                      value={`€ ${Number(profile?.totalWagerEur ?? 0).toFixed(2)}`}
                    />
                  </div>
                  {!hasNoTopGames && (
                    <section data-testid="public-profile-top-games">
                      <h2 className="public-profile-modal__section-title">{t("profile.public-profile.top-games", undefined, "Top games")}</h2>
                      <div className="public-profile-modal__top-games-grid">
                        {profile?.topGames?.map((game: PlayerProfileTopGame, index: number) => (
                          <ProfileGameThumbnail
                            key={`top-game-${game.gameId ?? index}`}
                            game={game}
                            fallbackImages={profile?.fallbackImages}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}

              {!loading && !error && (!canViewStatistics || hasNoStatistics) && (
                <div className="public-profile-modal__no-statistics">
                  <Icon
                    name="chartMixedSolidFull"
                    className="public-profile-modal__no-statistics-icon"
                  />
                  <span>{t("profile.public-profile.private-message", undefined, "This user has no public statistics")}</span>
                </div>
              )}
            </div>
          )}
        </Modal.Body>
      </section>
    </div>
  );
}
