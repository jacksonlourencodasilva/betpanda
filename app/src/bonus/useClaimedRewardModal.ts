import { useCallback, useEffect, useRef, useState } from "react";
import { useHistory } from "react-router";
import { RewardStatus, UserGameReward } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";

interface UseClaimedRewardModalOptions {
  reward: UserGameReward | undefined;
  onClose: () => void;
  onNavigate: () => void;
  getNavigatePath: (reward: UserGameReward) => string;
  onBeforeNavigate?: (reward: UserGameReward) => void;
}

export function useClaimedRewardModal({ reward, onClose, onNavigate, getNavigatePath, onBeforeNavigate }: UseClaimedRewardModalOptions): {
  play: () => void;
  dismiss: () => void;
  pending: boolean;
} {
  const history = useHistory();
  const dismissed = useRef(false);
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    dismissed.current = false;
    pendingRef.current = false;
    setPending(false);
  }, [reward]);

  const navigate = useCallback(() => {
    if (dismissed.current || !reward) return;
    onBeforeNavigate?.(reward);
    onNavigate();
    history.push(getNavigatePath(reward));
  }, [reward, onNavigate, onBeforeNavigate, getNavigatePath, history]);

  const play = useCallback(() => {
    if (!reward || pendingRef.current) return;

    if (reward.status === RewardStatus.CLAIMED) {
      navigate();
      return;
    }

    if (!reward.id) {
      onClose();
      return;
    }

    const finish = () => {
      pendingRef.current = false;
      setPending(false);
      navigate();
    };

    pendingRef.current = true;
    setPending(true);
    getContainer().getUserRewardService().claimReward(reward.id).then(finish).catch(finish);
  }, [reward, navigate, onClose]);

  const dismiss = useCallback(() => {
    dismissed.current = true;
    onClose();
  }, [onClose]);

  return { play, dismiss, pending };
}
