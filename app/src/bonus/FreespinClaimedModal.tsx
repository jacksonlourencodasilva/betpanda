import { useCallback } from "react";
import { t } from "../i18n";
import { UserGameReward } from "../http/protocol";
import { RewardClaimedModal } from "./RewardClaimedModal";
import { useClaimedRewardModal } from "./useClaimedRewardModal";

interface FreespinClaimedModalProps {
  reward?: UserGameReward;
  activeCurrency?: string;
  onClose: () => void;
  onNavigate: () => void;
  setActiveCurrency: (currencyCode: string) => void;
}

export function FreespinClaimedModal({ reward, activeCurrency, onClose, onNavigate, setActiveCurrency }: FreespinClaimedModalProps): JSX.Element | null {
  const getNavigatePath = useCallback((r: UserGameReward): string => {
    return r.gameId ? `/casino/play/${r.gameId}/freespins` : "/casino";
  }, []);

  const onBeforeNavigate = useCallback(
    (r: UserGameReward): void => {
      if (r.currencyCode && r.currencyCode !== activeCurrency) {
        setActiveCurrency(r.currencyCode);
      }
    },
    [activeCurrency, setActiveCurrency],
  );

  const { play, dismiss, pending } = useClaimedRewardModal({ reward, onClose, onNavigate, getNavigatePath, onBeforeNavigate });

  if (!reward) return null;

  return (
    <RewardClaimedModal
      onDismiss={dismiss}
      onPlay={play}
      playLabel={t("rewards.claim-dialog.play")}
      playDisabled={pending}
    >
      <h4>{t("rewards.claim-dialog.title")}</h4>
      <p>{t("rewards.claim-dialog.text", { freespins: reward.nrOfFreeSpins })}</p>
    </RewardClaimedModal>
  );
}

export default FreespinClaimedModal;
