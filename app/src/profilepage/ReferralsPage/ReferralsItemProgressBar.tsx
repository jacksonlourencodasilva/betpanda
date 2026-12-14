import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { t } from "../../i18n";

export interface ProgressBarProps {
  /** A number between 0 and 100 */
  currentProgress: number;
  /** Optional label to show inside the bar */
  label?: string;
}

export function ReferralItemProgressBar({ currentProgress, label }: ProgressBarProps) {
  const progress = Math.min(Math.max(currentProgress, 0), 100);

  return (
    <div
      className="referrals-page__progress-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      data-testid="referral-progress-bar"
    >
      <div
        className="referrals-page__progress-bar__fill"
        style={{ width: `${progress}%` }}
        data-testid="referral-progress-bar-fill"
      />
      <span
        className="referrals-page__progress-bar__label"
        data-testid="referral-progress-bar-label"
      >
        {label ?? `${t("referrals.item.qualifying")} ${progress}%`}
      </span>
      {progress >= 100 && (
        <Icon
          name="checkmark"
          size={20}
          className="referrals-page__progress-bar__icon"
          data-testid="referral-progress-bar-checkmark"
        />
      )}
    </div>
  );
}
