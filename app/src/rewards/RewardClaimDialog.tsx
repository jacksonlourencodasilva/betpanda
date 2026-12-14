import { Modal } from "react-bootstrap";
import { Currency, RewardType, UserGameReward } from "../http/protocol";
import { t } from "../i18n";
import { BrandA, BrandLink } from "../ui/buttons/buttons";
import { MenuCloseButton } from "../ui/navigation/Menu";
import CurrencyFormatter from "../utils/CurrencyFormatter";
import { RewardClaimedStatus } from "./Reward";

interface RewardClaimDialogProps {
  status: RewardClaimedStatus;
  reward: UserGameReward;
  currency?: Currency;
  onClose: () => void;
  onPlay: () => void;
}

export const RewardClaimDialog = ({ status, reward, currency, onClose, onPlay }: RewardClaimDialogProps) => {
  const rewardType = reward.rewardTemplate?.rewardType;

  return (
    <Modal
      dialogClassName={"action-dialog action-dialog--stacked"}
      show={status === RewardClaimedStatus.ERROR || status === RewardClaimedStatus.COMPLETE}
    >
      <Modal.Header>
        <div
          className={"menu-close"}
          onClick={onClose}
        >
          <MenuCloseButton />
        </div>
      </Modal.Header>
      <Modal.Body>
        {status === RewardClaimedStatus.COMPLETE && (
          <>
            <h4>{t("rewards.claim-dialog.title")}</h4>
            <p>
              {rewardType === RewardType.freespins && <>{t("rewards.claim-dialog.text", { freespins: reward.nrOfFreeSpins })}</>}
              {rewardType === RewardType.cash && (
                <>
                  {t("rewards.claim-dialog.cash-text", {
                    currencyName: currency?.name ?? "",
                    amount: CurrencyFormatter.formatWithSymbolExact(currency, reward.amount),
                  })}
                </>
              )}
              {rewardType === RewardType.freebet && (
                <>
                  {t("rewards.claim-dialog.freebet-text", {
                    currencyName: currency?.name ?? "",
                    amount: CurrencyFormatter.formatWithSymbolExact(currency, reward.amount),
                  })}
                </>
              )}
            </p>
            <div className={"actions"}>
              {rewardType === RewardType.freespins && (
                <BrandA
                  onClick={onPlay}
                  className={"btn btn-cta"}
                >
                  {t("rewards.claim-dialog.play")}
                </BrandA>
              )}
              {rewardType === RewardType.freebet && (
                <BrandLink
                  to={"/sportsbook"}
                  className={"btn btn-cta"}
                >
                  {t("rewards.claim-dialog.play-sports")}
                </BrandLink>
              )}
              <BrandA
                className={"btn btn-secondary-popup"}
                onClick={onClose}
              >
                {t("rewards.claim-dialog.close")}
              </BrandA>
            </div>
          </>
        )}
        {status === RewardClaimedStatus.ERROR && (
          <>
            <h4>{t("rewards.claim-dialog.title-error")}</h4>
            <p>{t("rewards.claim-dialog.text-error", { freespins: reward.nrOfFreeSpins })}</p>
            <div className={"actions"}>
              <BrandA
                className={"btn btn-secondary-popup"}
                onClick={onClose}
              >
                {t("rewards.claim-dialog.close")}
              </BrandA>
            </div>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
};
