import { useAppDispatch } from "../RootReducer";
import { useAppSelector } from "../RootReducer";
import { DepositRewardType } from "../http/protocol";
import { showCashier } from "../payments/DepositActions";
import { t } from "../i18n";
import { FadeInImage } from "../core/ui/molecules/FadeInImage/FadeInImage";
import { Heading } from "../core/ui/atoms/Heading/Heading";
import { RequestState } from "./BonusReducer";
import "./BonusPage.scss";

interface DepositRewardTermsProps {
  configId: number;
  onClaim: (offerId?: number) => void | Promise<unknown>;
}

const formatRewardType = (type?: string): string => {
  switch (type) {
    case DepositRewardType.CASH:
      return t("bonus.rewardType.cash");
    case DepositRewardType.FREESPINS:
      return t("bonus.rewardType.freespins");
    case DepositRewardType.FREEBET:
      return t("bonus.rewardType.freebet");
    default:
      return type ?? "";
  }
};

export const DepositRewardTerms = ({ configId, onClaim }: DepositRewardTermsProps) => {
  const dispatch = useAppDispatch();
  const config = useAppSelector((state) => state.bonus.nextDepositRewards?.find((r) => r.id === configId));
  const offer = useAppSelector((state) => state.bonus.offers?.find((o) => o.depositRewardConfigId === configId));
  const claimOfferStatus = useAppSelector((state) => state.bonus.claimOfferStatus);

  if (!config) {
    return null;
  }

  return (
    <>
      {config.imageUrl && config.imageUrl.trim().length > 0 && (
        <FadeInImage
          src={config.imageUrl}
          alt={config.name}
          className={"bonus-image bonus-terms-image"}
          objectFit="cover"
        />
      )}
      <h3 className={"bonus-name"}>
        {t("bonus.rewardTerms")} - {config.name}
      </h3>
      {config.description && <div className={"bonus-description"}>{config.description}</div>}
      <Heading
        as="h5"
        size="s"
        className="bonus-terms-title"
      >
        <i className={"material-icons"}>gavel</i> {t("bonus.bonusGeneralTerms")}
      </Heading>
      <div className={"details-item"}>
        <div>
          <strong>{config.currencyCode}</strong> — {formatRewardType(config.rewardType)}
        </div>
        {config.minDepositAmount != null && (
          <div>
            {t("bonus.terms.minDeposit")}: {config.minDepositAmount} {config.currencyCode}
          </div>
        )}
        {!config.useTemplateDefaults && config.maxRewardAmount != null && (
          <div>
            {t("bonus.terms.maxReward")}: {config.maxRewardAmount} {config.currencyCode}
          </div>
        )}
        {config.depositPercentage != null && (
          <div>
            {t("bonus.terms.depositPercentage")}: {Math.round(config.depositPercentage * 100)}%
          </div>
        )}
      </div>
      <div className={"button-container deposit-get-bonus"}>
        {offer ? (
          <button
            onClick={() => onClaim(offer.id)}
            className="btn btn-cta small"
            disabled={claimOfferStatus === RequestState.IN_PROGRESS}
            data-testid="deposit-reward-terms-claim-btn"
          >
            {t("bonus.claim", undefined, "Claim Bonus")}
          </button>
        ) : (
          <button
            onClick={() => dispatch(showCashier(true))}
            className="btn btn-cta small"
            data-testid="deposit-reward-terms-deposit-btn"
          >
            {t("global.depositButton")}
          </button>
        )}
      </div>
    </>
  );
};
