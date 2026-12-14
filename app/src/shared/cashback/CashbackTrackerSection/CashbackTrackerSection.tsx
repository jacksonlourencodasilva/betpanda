import clsx from "clsx";
import { useEffect, useState } from "react";
import { CashbackFrequency, CashbackType, ClaimResult, UpcomingCashback } from "@/http/protocol";
import { RequestState } from "@/http/Types";
import { t } from "@/i18n";
import { Heading } from "@/core/ui/atoms/Heading/Heading";
import { Text } from "@/core/ui/atoms/Text/Text";
import { useAppDispatch, useAppSelector } from "@/RootReducer";
import { claimInstantCashback, fetchCashback } from "@/shared/cashback/CashbackActions";
import { CashbackClaimModal } from "@/shared/cashback/CashbackClaimModal/CashbackClaimModal";
import { CashbackInstantItem } from "@/shared/cashback/CashbackInstantItem/CashbackInstantItem";
import { CashbackTrackerItem } from "@/shared/cashback/CashbackTrackerItem/CashbackTrackerItem";
import "./CashbackTrackerSection.scss";

const FREQUENCY_ORDER: Record<CashbackFrequency, number> = {
  [CashbackFrequency.DAILY]: 0,
  [CashbackFrequency.WEEKLY]: 1,
  [CashbackFrequency.MONTHLY]: 2,
  [CashbackFrequency.INSTANT]: 3,
};

const frequencyOrder = (frequency: CashbackFrequency | undefined): number => (frequency === undefined ? Number.MAX_SAFE_INTEGER : FREQUENCY_ORDER[frequency]);

const CASHBACK_POLL_INTERVAL_MS = 60_000;

const MAX_ITEMS_PER_ROW = 4;

const sortCashbackItems = (a: UpcomingCashback, b: UpcomingCashback): number => {
  const orderDiff = frequencyOrder(a.frequency) - frequencyOrder(b.frequency);
  return orderDiff !== 0 ? orderDiff : (a.configId ?? 0) - (b.configId ?? 0);
};

interface CashbackTrackerSectionProps {
  /** Section heading, rendered and hidden together with the rows or the fetch error. */
  title?: string;
}

export const CashbackTrackerSection = ({ title }: CashbackTrackerSectionProps): JSX.Element | null => {
  const dispatch = useAppDispatch();
  const payload = useAppSelector((app) => app.cashback.payload);
  const fetchStatus = useAppSelector((app) => app.cashback.fetchStatus);
  const claimStatus = useAppSelector((app) => app.cashback.claimInstantStatus);
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null);
  const [claimedType, setClaimedType] = useState<CashbackType>(CashbackType.RAKEBACK);

  useEffect(() => {
    dispatch(fetchCashback());
    const interval = setInterval(() => {
      dispatch(fetchCashback());
    }, CASHBACK_POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [dispatch]);

  const itemsOfType = (type: CashbackType): UpcomingCashback[] =>
    (payload ?? [])
      .filter((item) => item.type === type)
      .sort(sortCashbackItems)
      .slice(0, MAX_ITEMS_PER_ROW);

  const rakebackItems = itemsOfType(CashbackType.RAKEBACK);
  const cashbackItems = itemsOfType(CashbackType.CASHBACK);
  const fetchFailed = fetchStatus === RequestState.ERROR;
  const hasItems = rakebackItems.length > 0 || cashbackItems.length > 0;

  if (!fetchFailed && !hasItems && !claimResult) {
    return null;
  }

  const onClaimInstant = (item: UpcomingCashback) => async (): Promise<void> => {
    if (item.configId === undefined) {
      return;
    }
    const result = await dispatch(claimInstantCashback(item.configId));
    if (result) {
      setClaimedType(item.type ?? CashbackType.RAKEBACK);
      setClaimResult(result);
    }
  };

  const renderItem = (item: UpcomingCashback): JSX.Element =>
    item.frequency === CashbackFrequency.INSTANT ? (
      <CashbackInstantItem
        key={item.configId}
        item={item}
        claiming={item.configId !== undefined && claimStatus[item.configId] === RequestState.IN_PROGRESS}
        claimError={item.configId !== undefined && claimStatus[item.configId] === RequestState.ERROR}
        onClaim={onClaimInstant(item)}
      />
    ) : (
      <CashbackTrackerItem
        key={item.configId}
        item={item}
      />
    );

  const isTitled = title !== undefined;

  const sectionClassName = (modifier?: string): string => clsx("cashback-tracker-section", modifier, isTitled && "cashback-tracker-section--titled");

  const heading = isTitled && (
    <Heading
      as="h5"
      size="2xs"
      className="cashback-tracker-section__title"
    >
      {title}
    </Heading>
  );

  const renderRows = (): JSX.Element | null => {
    if (fetchFailed) {
      return (
        <section
          className={sectionClassName("cashback-tracker-section--error")}
          data-testid="cashback-tracker-section"
        >
          {heading}
          <Text
            size="s"
            className="cashback-tracker-section__error"
            role="alert"
            data-testid="cashback-fetch-error"
          >
            {t("rewards.fetch-error.body", undefined, "We couldn't load your rewards right now. Please try again later.")}
          </Text>
        </section>
      );
    }
    if (!hasItems) {
      return null;
    }
    return (
      <section
        className={sectionClassName()}
        data-testid="cashback-tracker-section"
      >
        {heading}
        {rakebackItems.length > 0 && <div className="cashback-tracker-section__row">{rakebackItems.map(renderItem)}</div>}
        {cashbackItems.length > 0 && <div className="cashback-tracker-section__row">{cashbackItems.map(renderItem)}</div>}
      </section>
    );
  };

  // The modal is rendered outside the rows so a failed or emptied refetch after a claim cannot unmount it.
  return (
    <>
      {renderRows()}
      {claimResult && (
        <CashbackClaimModal
          show
          amount={claimResult.amount ?? 0}
          currencyCode={claimResult.currency ?? ""}
          type={claimedType}
          onClose={() => setClaimResult(null)}
        />
      )}
    </>
  );
};
