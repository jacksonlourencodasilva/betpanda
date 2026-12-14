import { Button } from "@/core/ui/atoms/Button/Button";
import { Icon } from "@/core/ui/atoms/Icon/Icon";
import { Tooltip } from "@/core/ui/atoms/Tooltip/Tooltip";
import { UpcomingCashback } from "@/http/protocol";
import { t } from "@/i18n";
import { useAppSelector } from "@/RootReducer";
import { getCurrencyDefinitionByCode } from "@/selectors/settings-selectors";
import { CashbackAmount } from "@/shared/cashback/CashbackAmount/CashbackAmount";
import { namespaceFor, nounFor } from "@/shared/cashback/cashbackCopy";
import { CashbackLockedAffordance } from "@/shared/cashback/CashbackLockedAffordance/CashbackLockedAffordance";
import "./CashbackInstantItem.scss";

interface CashbackInstantItemProps {
  item: UpcomingCashback;
  claiming: boolean;
  claimError: boolean;
  onClaim: () => void;
}

export const CashbackInstantItem = ({ item, claiming, claimError, onClaim }: CashbackInstantItemProps): JSX.Element => {
  const currency = useAppSelector((app) => getCurrencyDefinitionByCode(app, item.currency ?? ""));
  const locked = item.notEligibleReason !== undefined;
  const claimable = !locked && item.claimable === true && (item.amount ?? 0) > 0;
  const claimDisabled = claiming || !claimable;
  const namespace = namespaceFor(item.type);
  const noun = nounFor(item.type);
  const lockedKey = `${namespace}.locked`;

  return (
    <div className="cashback-instant-item">
      <div className="cashback-instant-item__header">
        <span className="cashback-instant-item__label">{t(`${namespace}.instant.label`, undefined, `Instant ${noun}`)}</span>
        <Tooltip
          tooltipId={`cashback-instant-info-tooltip-${item.configId ?? item.type}`}
          className="cashback-instant-item__info"
          content={t(
            `${namespace}.instant.info-tooltip.body`,
            undefined,
            `Instant ${noun} accrues in real time on your wagering activity. Claim anytime to move it to your balance.`,
          )}
        >
          <Button
            variant="icon"
            className="cashback-instant-item__info-button"
            aria-label={t(`${namespace}.instant.info-tooltip.label`, undefined, `About instant ${noun}`)}
            data-testid="cashback-instant-info-trigger"
          >
            <Icon
              name="info"
              size={14}
              className="cashback-instant-item__info-icon"
            />
          </Button>
        </Tooltip>
      </div>
      {locked ? (
        <CashbackLockedAffordance
          translationKey={item.translationKey ?? lockedKey}
          requiredLevel={item.requiredLevel}
        />
      ) : (
        <div className="cashback-instant-item__body">
          <CashbackAmount
            currency={currency}
            amount={item.amount}
          />
          <Button
            variant="cta"
            size="small"
            className="cashback-instant-item__claim-button"
            disabled={claimDisabled}
            onClick={onClaim}
            data-testid="cashback-instant-claim"
          >
            {t(`${namespace}.claim`, undefined, "Claim")}
          </Button>
        </div>
      )}
      {claimError && (
        <p
          className="cashback-instant-item__error"
          role="alert"
          data-testid="cashback-instant-claim-error"
        >
          {t(`${namespace}.instant.claim-error.body`, undefined, `We couldn't claim your ${noun}. Please try again.`)}
        </p>
      )}
    </div>
  );
};
