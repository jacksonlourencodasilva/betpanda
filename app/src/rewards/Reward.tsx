import { useState } from "react";
import { RewardType, UserGameReward } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { useAppSelector } from "../RootReducer";
import { getCasinoGameById } from "../selectors/casino-selectors";
import { getCurrencyDefinitionByCode } from "../selectors/settings-selectors";
import { BrandA } from "../ui/buttons/buttons";
import CurrencyFormatter from "../utils/CurrencyFormatter";
import { RewardCardContent } from "./RewardCardContent";

export enum RewardClaimedStatus {
  NONE,
  IN_PROGRESS,
  COMPLETE,
  ERROR,
}

export type SettledClaimStatusType = RewardClaimedStatus.COMPLETE | RewardClaimedStatus.ERROR;

interface RewardProps {
  reward: UserGameReward;
  onClaimSettled: (reward: UserGameReward, status: SettledClaimStatusType) => void;
}

export const Reward = (props: RewardProps): JSX.Element => {
  const [status, setStatus] = useState(RewardClaimedStatus.NONE);
  const claim = () => {
    setStatus(RewardClaimedStatus.IN_PROGRESS);
    props.reward?.id &&
      getContainer()
        .getUserRewardService()
        .claimReward(props.reward.id)
        .then(() => {
          // Stays locked until a refresh drops the card, so a claimed reward can't be claimed twice.
          setStatus(RewardClaimedStatus.COMPLETE);
          props.onClaimSettled(props.reward, RewardClaimedStatus.COMPLETE);
        })
        .catch(() => {
          setStatus(RewardClaimedStatus.NONE);
          props.onClaimSettled(props.reward, RewardClaimedStatus.ERROR);
        });
  };

  const r = props.reward;
  const game = useAppSelector((app) => getCasinoGameById(app, r.gameId ?? -1));
  const currency = useAppSelector((app) => getCurrencyDefinitionByCode(app, r.currencyCode ?? ""));

  if (!game && props.reward.rewardTemplate?.rewardType === RewardType.freespins) {
    return <></>;
  }

  return (
    <>
      <div className={"row"}>
        {r.rewardTemplate?.imageUrl && (
          <div className={"col-md-2 image"}>
            <div
              className={"bonus-image reward-icon"}
              style={r.rewardTemplate?.iconUrl ? { backgroundImage: `url('${r.rewardTemplate?.iconUrl}')` } : {}}
            ></div>
          </div>
        )}
        <div className={"col-md-7 content"}>
          {r.rewardTemplate?.rewardType === RewardType.freespins && (
            <RewardCardContent
              titleKey="rewards.freespins-title"
              descriptionKey="rewards.freespins-description"
              titleOverride={r.rewardTemplate.titleKey}
              descriptionOverride={r.rewardTemplate.descriptionKey}
              expires={r.expires}
              params={{ freespins: r.nrOfFreeSpins, game: game?.name }}
            />
          )}
          {r.rewardTemplate?.rewardType === RewardType.cash && (
            <RewardCardContent
              titleKey="rewards.cash-title"
              descriptionKey="rewards.cash-description"
              titleOverride={r.rewardTemplate.titleKey}
              descriptionOverride={r.rewardTemplate.descriptionKey}
              expires={r.expires}
              params={{ amount: CurrencyFormatter.formatWithSymbolExact(currency, r.amount) }}
            />
          )}
          {r.rewardTemplate?.rewardType === RewardType.freebet && (
            <RewardCardContent
              titleKey="rewards.freebet-title"
              descriptionKey="rewards.freebet-description"
              titleOverride={r.rewardTemplate.titleKey}
              descriptionOverride={r.rewardTemplate.descriptionKey}
              expires={r.expires}
              params={{ amount: CurrencyFormatter.formatWithSymbolExact(currency, r.amount) }}
            />
          )}
        </div>
        <div className={"col-md-3 actions"}>
          <BrandA
            className={"btn btn-cta small"}
            loading={status !== RewardClaimedStatus.NONE}
            onClick={claim}
          >
            {t("rewards.claim")}
          </BrandA>
        </div>
      </div>
    </>
  );
};
