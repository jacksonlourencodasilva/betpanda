import { useEffect, useRef } from "react";
import { Redirect } from "react-router";
import { useHistory } from "react-router-dom";
import { UserGameReward } from "../http/protocol";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { getCurrencyDefinitionByCode } from "../selectors/settings-selectors";
import { fetchBalance, setActiveCurrency } from "../user/UserActions";
import { RewardClaimedStatus, SettledClaimStatusType } from "./Reward";
import { RewardClaimDialog } from "./RewardClaimDialog";

export interface ClaimedRewardType {
  reward: UserGameReward;
  status: SettledClaimStatusType;
}

interface RewardClaimConfirmationProps {
  claimedReward?: ClaimedRewardType;
  activeCurrency?: string;
  onClose: () => void;
}

interface ClaimedRewardDialogProps {
  claimedReward: ClaimedRewardType;
  activeCurrency?: string;
  onClose: () => void;
}

// Starts from the value at mount, so opening the dialog is not mistaken for a currency change.
function usePreviousSinceMount<T>(value: T): T {
  const ref = useRef<T>(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
}

const ClaimedRewardDialog = ({ claimedReward, activeCurrency, onClose }: ClaimedRewardDialogProps): JSX.Element => {
  const { reward, status } = claimedReward;
  const dispatch = useAppDispatch();
  const history = useHistory();
  const previousCurrency = usePreviousSinceMount(activeCurrency);
  const currency = useAppSelector((app) => getCurrencyDefinitionByCode(app, reward.currencyCode ?? ""));
  const playUrl = "/casino/play/" + reward.gameId + "/freespins";

  const play = (): void => {
    if (reward.currencyCode === activeCurrency) {
      history.push(playUrl);
    } else if (reward.currencyCode) {
      const switchCurrencyAction = setActiveCurrency(reward.currencyCode);
      dispatch(switchCurrencyAction);
    }
  };

  const close = (): void => {
    dispatch(fetchBalance());
    onClose();
  };

  // Play in another currency switches the active currency first; the game opens once the switch lands.
  if (previousCurrency !== activeCurrency && status === RewardClaimedStatus.COMPLETE) {
    return <Redirect to={playUrl} />;
  }

  return (
    <RewardClaimDialog
      status={status}
      reward={reward}
      currency={currency}
      onClose={close}
      onPlay={play}
    />
  );
};

/**
 * The claim result dialog, rendered from the reward the player claimed rather than from the live list,
 * so a background refresh that drops or reloads the list cannot close it.
 */
export const RewardClaimConfirmation = ({ claimedReward, activeCurrency, onClose }: RewardClaimConfirmationProps): JSX.Element | null => {
  if (!claimedReward) {
    return null;
  }

  return (
    <ClaimedRewardDialog
      claimedReward={claimedReward}
      activeCurrency={activeCurrency}
      onClose={onClose}
    />
  );
};
