import { useEffect, useRef, useState } from "react";
import UFO from "../../assets/cow_ufo.png";
import { RequestState } from "../../bonus/BonusReducer";
import { loadCasinoGames } from "../../casino/CasinoActions";
import { CasinoStatus } from "../../casino/CasinoReducer";
import { Heading } from "../../core/ui/atoms/Heading/Heading";
import { Text } from "../../core/ui/atoms/Text/Text";
import { UserGameReward } from "../../http/protocol";
import { t } from "../../i18n";
import { Reward, SettledClaimStatusType } from "../../rewards/Reward";
import { ClaimedRewardType, RewardClaimConfirmation } from "../../rewards/RewardClaimConfirmation";
import { fetchRewards } from "../../rewards/UserRewardActions";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { getCasinoGames } from "../../selectors/casino-selectors";
import { getActiveCurrencyCode } from "../../selectors/user-selectors";
import { AccountCard } from "../../ui/AccountUI";
import { isRewardVisible } from "../isRewardVisible";
import { useClaimableRewards } from "../useClaimableRewards";
import "./ClaimableRewardsSection.scss";

const ClaimableRewardsLoader = (): JSX.Element => (
  <div
    className="js-loader"
    role="status"
    data-testid="claimable-rewards-loader"
  >
    <div className="lds-facebook">
      <div />
      <div />
      <div />
    </div>
  </div>
);

const ClaimableRewardsEmptyState = (): JSX.Element => (
  <div
    className={"row notFound-content"}
    data-testid="claimable-rewards-empty"
  >
    <div className="notFound-wrapper">
      <img
        className={"notFound"}
        src={UFO}
        alt=""
        width={511}
        height={900}
      />
      <Text
        size="m"
        className="notFound-text"
      >
        {t("rewards.rewardsEmpty", undefined, "No rewards found at the moment...")}
      </Text>
    </div>
  </div>
);

const ClaimableRewardsErrorState = (): JSX.Element => (
  <Text
    size="m"
    role="alert"
    data-testid="claimable-rewards-error"
  >
    {t("rewards.fetch-error.body", undefined, "We couldn't load your rewards right now. Please try again later.")}
  </Text>
);

interface ClaimableRewardsListProps {
  rewards: UserGameReward[];
  onClaimSettled: (reward: UserGameReward, status: SettledClaimStatusType) => void;
}

const ClaimableRewardsList = ({ rewards, onClaimSettled }: ClaimableRewardsListProps): JSX.Element => {
  if (!rewards.length) {
    return <ClaimableRewardsEmptyState />;
  }
  return (
    <>
      {rewards.map((reward) => (
        <div
          key={reward.id}
          data-testid={`claimable-reward-${reward.id}`}
        >
          <AccountCard>
            <Reward
              reward={reward}
              onClaimSettled={onClaimSettled}
            />
          </AccountCard>
        </div>
      ))}
    </>
  );
};

/**
 * The player's claimable game rewards, soonest expiry first, each with the existing claim flow.
 * Free spins are listed only once the casino lobby has loaded, because they need their game.
 */
export const ClaimableRewardsSection = (): JSX.Element => {
  const dispatch = useAppDispatch();
  const activeCurrency = useAppSelector(getActiveCurrencyCode);
  const casinoStatus = useAppSelector((app) => app.casino.status);
  const games = useAppSelector(getCasinoGames);
  const { rewards, status, reload } = useClaimableRewards();
  // Claims on different cards can settle back to back; each confirmation waits for the player to close the one before it.
  const [claimedRewards, setClaimedRewards] = useState<ClaimedRewardType[]>([]);

  // A failed lobby is retried once per mount; retrying on every ERROR would loop while the lobby keeps failing.
  const hasRetriedCasinoLoad = useRef(false);
  useEffect(() => {
    if (casinoStatus === CasinoStatus.NONE) {
      dispatch(loadCasinoGames());
    } else if (casinoStatus === CasinoStatus.ERROR && !hasRetriedCasinoLoad.current) {
      hasRetriedCasinoLoad.current = true;
      dispatch(loadCasinoGames());
    }
  }, [dispatch, casinoStatus]);

  const onClaimSettled = (reward: UserGameReward, claimStatus: SettledClaimStatusType): void => {
    setClaimedRewards((queue) => [...queue, { reward, status: claimStatus }]);
  };

  const closeClaimConfirmation = (): void => {
    setClaimedRewards((queue) => queue.slice(1));
    // Hides the cards until the list is refetched (or the refetch fails), so a just-claimed reward can't be claimed twice.
    void reload();
    // Keeps the shared unread badge in sync with the claim, without marking anything read.
    dispatch(fetchRewards());
  };

  const isLoading = casinoStatus === CasinoStatus.LOADING || casinoStatus === CasinoStatus.NONE || status === RequestState.IN_PROGRESS;
  // Without the lobby every free-spins reward would be hidden, so a failed lobby is an error rather than an empty list.
  const hasLoadError = status === RequestState.ERROR || casinoStatus === CasinoStatus.ERROR;

  const renderContent = (): JSX.Element => {
    if (isLoading) {
      return <ClaimableRewardsLoader />;
    }
    if (hasLoadError) {
      return <ClaimableRewardsErrorState />;
    }
    return (
      <ClaimableRewardsList
        rewards={rewards.filter((reward) => isRewardVisible(reward, games))}
        onClaimSettled={onClaimSettled}
      />
    );
  };

  return (
    <section
      className="claimable-rewards-section"
      data-testid="claimable-rewards-section"
    >
      <Heading
        as="h5"
        size="2xs"
        className="claimable-rewards-section__title"
      >
        {t("rewards-hub.claimable-title", undefined, "Claimable rewards")}
      </Heading>
      {renderContent()}
      <RewardClaimConfirmation
        key={claimedRewards[0]?.reward.id}
        claimedReward={claimedRewards[0]}
        activeCurrency={activeCurrency}
        onClose={closeClaimConfirmation}
      />
    </section>
  );
};
