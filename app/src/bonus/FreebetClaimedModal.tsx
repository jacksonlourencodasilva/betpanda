import { t } from "../i18n";
import { UserGameReward } from "../http/protocol";
import { useAppSelector } from "../RootReducer";
import CurrencyFormatter from "../utils/CurrencyFormatter";
import { RewardClaimedModal } from "./RewardClaimedModal";
import { useClaimedRewardModal } from "./useClaimedRewardModal";

const FREEBET_PATH = "/sportsbook";
const getNavigatePath = (): string => FREEBET_PATH;

interface FreebetClaimedModalProps {
  reward?: UserGameReward;
  onClose: () => void;
  onNavigate: () => void;
}

export function FreebetClaimedModal({ reward, onClose, onNavigate }: FreebetClaimedModalProps): JSX.Element | null {
  const settings = useAppSelector((state) => state.settings.settings);

  const { play, dismiss, pending } = useClaimedRewardModal({ reward, onClose, onNavigate, getNavigatePath });

  if (!reward) return null;

  const currency = settings?.currencies?.find((c) => c.code === reward.currencyCode);
  const formattedAmount = CurrencyFormatter.formatWithSymbol(currency, reward.amount);

  return (
    <RewardClaimedModal
      onDismiss={dismiss}
      onPlay={play}
      playLabel={t("rewards.claim-dialog.play-sports")}
      playDisabled={pending}
    >
      <h4>{t("rewards.claim-dialog.title")}</h4>
      <p>
        {t("rewards.claim-dialog.freebet-text", {
          currencyName: reward.currencyCode ?? "",
          amount: formattedAmount,
        })}
      </p>
    </RewardClaimedModal>
  );
}

export default FreebetClaimedModal;
