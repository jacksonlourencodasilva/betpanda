import { CashbackFrequency, CashbackType, UpcomingCashback } from "@/http/protocol";
import { t } from "@/i18n";
import { useAppSelector } from "@/RootReducer";
import { getCurrencyDefinitionByCode } from "@/selectors/settings-selectors";
import { CashbackAmount } from "@/shared/cashback/CashbackAmount/CashbackAmount";
import { capitalizedNounFor, namespaceFor, nounFor } from "@/shared/cashback/cashbackCopy";
import { CashbackLockedAffordance } from "@/shared/cashback/CashbackLockedAffordance/CashbackLockedAffordance";
import { getDurationParts } from "@/shared/cashback/duration";
import "./CashbackTrackerItem.scss";

interface CashbackTrackerItemProps {
  item: UpcomingCashback;
}

const labelFor = (type: CashbackType | undefined, frequency: CashbackFrequency | undefined): { key: string; fallback: string } => {
  const namespace = namespaceFor(type);
  const noun = nounFor(type);
  switch (frequency) {
    case CashbackFrequency.DAILY:
      return { key: `${namespace}.daily.label`, fallback: `Daily ${noun}` };
    case CashbackFrequency.WEEKLY:
      return { key: `${namespace}.weekly.label`, fallback: `Weekly ${noun}` };
    case CashbackFrequency.MONTHLY:
      return { key: `${namespace}.monthly.label`, fallback: `Monthly ${noun}` };
    default:
      return { key: `${namespace}.label`, fallback: capitalizedNounFor(type) };
  }
};

const countdownText = (type: CashbackType | undefined, msUntilCredit: number): string => {
  const namespace = namespaceFor(type);
  const parts = getDurationParts(msUntilCredit);
  if (parts.days !== undefined) {
    return t(`${namespace}.in-days`, { days: parts.days }, "in {{days}}d");
  }
  return t(`${namespace}.in-hours-minutes`, { hours: parts.hours ?? 0, minutes: parts.minutes ?? 0 }, "in {{hours}}h {{minutes}}min");
};

export const CashbackTrackerItem = ({ item }: CashbackTrackerItemProps): JSX.Element => {
  const currency = useAppSelector((app) => getCurrencyDefinitionByCode(app, item.currency ?? ""));
  const locked = item.notEligibleReason !== undefined;
  const payoutTimeMs = item.scheduledPayoutTime?.getTime();
  const msUntilCredit = payoutTimeMs !== undefined ? payoutTimeMs - Date.now() : 0;
  const label = labelFor(item.type, item.frequency);
  const lockedKey = `${namespaceFor(item.type)}.locked`;

  return (
    <div className="cashback-tracker-item">
      <span className="cashback-tracker-item__label">{t(label.key, undefined, label.fallback)}</span>
      {locked ? (
        <CashbackLockedAffordance
          translationKey={item.translationKey ?? lockedKey}
          requiredLevel={item.requiredLevel}
        />
      ) : (
        <>
          <CashbackAmount
            currency={currency}
            amount={item.amount}
          />
          <span className="cashback-tracker-item__meta">{countdownText(item.type, msUntilCredit)}</span>
        </>
      )}
    </div>
  );
};
