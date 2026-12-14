import { useEffect, useRef, useState } from "react";
import UFO from "../assets/cow_ufo.png";
import { RequestState } from "../bonus/BonusReducer";
import { loadCasinoGames } from "../casino/CasinoActions";
import { CasinoStatus } from "../casino/CasinoReducer";
import { UserGameReward } from "../http/protocol";
import { t } from "../i18n";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { getActiveCurrencyCode } from "../selectors/user-selectors";
import { AccountCard } from "../ui/AccountUI";
import { Reward, SettledClaimStatusType } from "./Reward";
import { ClaimedRewardType, RewardClaimConfirmation } from "./RewardClaimConfirmation";
import { fetchRewards } from "./UserRewardActions";
import { useRewardStream } from "./useRewardStream";

const REWARDS_POLL_INTERVAL_MS = 60_000;

// The shared slice goes through IN_PROGRESS on every refresh; only the page's own first fetch shows the loader.
// A status left over from an earlier fetch elsewhere is ignored until this page's request has been seen.
const useHasFirstFetchSettled = (status: RequestState): boolean => {
  const [hasSettled, setHasSettled] = useState(false);
  const hasSeenFirstRequest = useRef(false);
  useEffect(() => {
    if (status === RequestState.IN_PROGRESS) {
      hasSeenFirstRequest.current = true;
    } else if (hasSeenFirstRequest.current && (status === RequestState.OK || status === RequestState.ERROR)) {
      setHasSettled(true);
    }
  }, [status]);

  return hasSettled;
};

export const UserRewardsPage = () => {
  const activeCurrency = useAppSelector((app) => getActiveCurrencyCode(app));
  const casinoStatus = useAppSelector((app) => app.casino.status);
  const dispatch = useAppDispatch();
  useEffect(() => {
    window.scroll(0, 0);
    dispatch(fetchRewards(true));
    if (casinoStatus !== CasinoStatus.DONE) {
      dispatch(loadCasinoGames());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);
  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(fetchRewards());
    }, REWARDS_POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [dispatch]);
  useRewardStream(() => dispatch(fetchRewards()));
  const rewards = useAppSelector((app) => app.rewards.rewards);
  const status = useAppSelector((app) => app.rewards.rewardsStatus);
  // Claims on different cards can settle back to back; each confirmation waits for the player to close the one before it.
  const [claimedRewards, setClaimedRewards] = useState<ClaimedRewardType[]>([]);

  const isFirstLoad = !useHasFirstFetchSettled(status);

  const onClaimSettled = (reward: UserGameReward, claimStatus: SettledClaimStatusType): void => {
    setClaimedRewards((queue) => [...queue, { reward, status: claimStatus }]);
  };

  const closeClaimConfirmation = (): void => {
    setClaimedRewards((queue) => queue.slice(1));
    dispatch(fetchRewards());
  };

  const isLoading = casinoStatus === CasinoStatus.LOADING || casinoStatus === CasinoStatus.NONE || isFirstLoad;

  const renderContent = (): JSX.Element => {
    if (isLoading) {
      return (
        <div
          id="jsLoader"
          className="js-loader"
          role="status"
        >
          <div className="lds-facebook">
            <div />
            <div />
            <div />
          </div>
        </div>
      );
    }

    return (
      <>
        <h4 className={"section"}>{t("rewards.title")}</h4>
        {rewards.length ? (
          rewards.map((r: UserGameReward) => (
            <AccountCard key={r.id}>
              <Reward
                reward={r}
                onClaimSettled={onClaimSettled}
              />
            </AccountCard>
          ))
        ) : (
          <div className={"row notFound-content"}>
            <div className="notFound-wrapper">
              <img
                className={"notFound"}
                src={UFO}
                alt={"Not found"}
                width={511}
                height={900}
              />
              <p className={"notFound-text"}>{t("rewards.rewardsEmpty")}</p>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <div className={"content-padding"}>
      {renderContent()}
      <RewardClaimConfirmation
        key={claimedRewards[0]?.reward.id}
        claimedReward={claimedRewards[0]}
        activeCurrency={activeCurrency}
        onClose={closeClaimConfirmation}
      />
    </div>
  );
};
