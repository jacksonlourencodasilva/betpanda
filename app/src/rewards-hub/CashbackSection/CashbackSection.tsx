import { FeatureFlags, useFeatureFlag } from "../../core/feature-flags/FeatureFlagContext";
import { t } from "../../i18n";
import { CashbackTrackerSection } from "../../shared/cashback/CashbackTrackerSection/CashbackTrackerSection";

/**
 * The player's rakeback and cashback, with the same items and instant claim as the account rewards page.
 * Stays mounted while the flag is on: the tracker hides itself when empty, and unmounting it
 * would close a claim confirmation that is still open.
 */
export function CashbackSection(): JSX.Element | null {
  const isRakebackEnabled = useFeatureFlag(FeatureFlags.RAKEBACK);

  if (!isRakebackEnabled) {
    return null;
  }

  return <CashbackTrackerSection title={t("rewards-hub.cashback-title", undefined, "Rakeback & cashback")} />;
}
