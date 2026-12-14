import { t } from "../../i18n";

interface ReferralsSummaryProps {
  totalRewards: number;
  totalReferrals: number;
  totalFreeSpins: number;
  totalRewardsCurrency: string;
  hasAnySummaryValue: boolean;
}

export function ReferralsSummary({ totalRewards, totalRewardsCurrency, totalReferrals, totalFreeSpins, hasAnySummaryValue }: ReferralsSummaryProps) {
  // Map “EUR” to the Euro sign; else render the currency string directly
  // NS-1725: Replace with Intl.NumberFormat or a currency utility for proper localization
  const currencySymbol = totalRewardsCurrency === "EUR" ? "€" : totalRewardsCurrency;

  return (
    <section
      className="referrals-page__summary"
      data-testid="referrals-summary"
    >
      {!hasAnySummaryValue ? (
        <header
          className="referrals-page__summary-empty"
          data-testid="referrals-summary-empty"
        >
          <h2 className="referrals-page__summary-empty-title">{t("referrals.summary.noEarningsTitle")}</h2>
          <p className="referrals-page__summary-empty-description">{t("referrals.summary.noEarningsDescription")}</p>
        </header>
      ) : (
        <>
          <div
            className="referrals-page__summary-total-container"
            data-testid="referrals-summary-friends"
          >
            <span
              className="referrals-page__summary-total"
              data-testid="referrals-summary-friends-count"
            >
              {totalReferrals}
            </span>
            <span
              className="referrals-page__summary-label"
              data-testid="referrals-summary-friends-label"
            >
              {t("referrals.summary.friendsReferred")}
            </span>
          </div>
          {totalRewards > 0 && (
            <div
              className="referrals-page__summary-total-container"
              data-testid="referrals-summary-rewards"
            >
              <span
                className="referrals-page__summary-total"
                data-testid="referrals-summary-rewards-amount"
              >
                {currencySymbol}
                {totalRewards}
              </span>
              <span
                className="referrals-page__summary-label"
                data-testid="referrals-summary-rewards-label"
              >
                {t("referrals.summary.totalRewards")}
              </span>
            </div>
          )}
          {totalFreeSpins > 0 && (
            <div
              className="referrals-page__summary-total-container"
              data-testid="referrals-summary-freespins"
            >
              <span
                className="referrals-page__summary-total"
                data-testid="referrals-summary-freespins-count"
              >
                {totalFreeSpins}
              </span>
              <span
                className="referrals-page__summary-label"
                data-testid="referrals-summary-freespins-label"
              >
                {t("referrals.summary.freeSpinsEarned")}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
