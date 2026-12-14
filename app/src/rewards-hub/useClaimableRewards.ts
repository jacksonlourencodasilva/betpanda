import { useCallback, useEffect, useRef, useState } from "react";
import { RequestState } from "../bonus/BonusReducer";
import { UserGameReward } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { useRewardStream } from "../rewards/useRewardStream";

const REWARDS_POLL_INTERVAL_MS = 60_000;

/** The claimable list and its request state, as returned by {@link useClaimableRewards}. */
export interface UseClaimableRewardsResult {
  /** Claimable rewards, soonest expiry first. Kept from the last successful fetch. */
  rewards: UserGameReward[];
  /** `ERROR` when the latest fetch failed; the next poll or stream event retries. */
  status: RequestState;
  /** Refetches the list and shows it as loading until the response arrives. */
  reload: () => Promise<void>;
}

/**
 * Holds the expiry-sorted claimable list in local state rather than the shared rewards slice, so
 * the id-ordered rewards list and the unread badge are never affected, and nothing is marked as read.
 */
export const useClaimableRewards = (): UseClaimableRewardsResult => {
  const [rewards, setRewards] = useState<UserGameReward[]>([]);
  const [status, setStatus] = useState(RequestState.IN_PROGRESS);
  // Poll, stream and reload requests can overlap; only the latest may write state, and unmount bumps
  // the counter so no in-flight response is applied afterwards.
  const latestRequestRef = useRef(0);

  const refresh = useCallback(async (): Promise<void> => {
    const requestId = ++latestRequestRef.current;
    const isCurrent = (): boolean => requestId === latestRequestRef.current;
    try {
      const result = await getContainer().getUserRewardService().getClaimableRewards();
      if (isCurrent()) {
        setRewards(result.items ?? []);
        setStatus(RequestState.OK);
      }
    } catch {
      if (isCurrent()) {
        setStatus(RequestState.ERROR);
      }
    }
  }, []);

  const ignorePendingRequests = useCallback((): void => {
    latestRequestRef.current++;
  }, []);

  const reload = useCallback((): Promise<void> => {
    setStatus(RequestState.IN_PROGRESS);
    return refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), REWARDS_POLL_INTERVAL_MS);
    return () => {
      ignorePendingRequests();
      clearInterval(interval);
    };
  }, [refresh, ignorePendingRequests]);

  useRewardStream(() => void refresh());

  return { rewards, status, reload };
};
