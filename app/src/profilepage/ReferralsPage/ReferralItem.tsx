import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { t } from "../../i18n";
import { Progress } from "../../http/protocol";
import { formatDate } from "../../user/ui/utils";
import { ReferralItemProgressBar } from "./ReferralsItemProgressBar";

interface ReferralItemProps {
  referral: Progress;
  /** Parent will set exactly one of these */
  isInProgress?: boolean;
  isCompleted?: boolean;
  /** If the referral item is for an invitee, e.g. a user invited by the referrer */
  isInvitee?: boolean;
}

export function ReferralItem({ referral, isInProgress, isCompleted, isInvitee }: ReferralItemProps) {
  const base = "referrals-page__list-item";
  const status = referral.currentProgress ?? 0;
  const rewardComplete = status >= 100;
  const stateClass = isInProgress ? `${base}--in-progress` : isCompleted || rewardComplete ? `${base}--completed` : "";

  // Detect long content - check if progress label or reward text would be long
  const progressLabel = rewardComplete ? t("referrals.item.qualified") : `${t("referrals.item.qualifying")} ${status}%`;
  const rewardText = t("referrals.item.reward");

  // Character count threshold: if combined text exceeds ~20 characters, consider it long
  const isLongContent = progressLabel.length + rewardText.length > 20;
  const longContentClass = isLongContent ? `${base}--long-content` : "";
  const finalClassName = isInvitee ? `${base} ${base}--invitee ${longContentClass}`.trim() : `${base} ${stateClass} ${longContentClass}`.trim();

  return (
    <li
      key={referral.userUid}
      className={finalClassName}
      data-testid={isInvitee ? "referral-item-invitee" : isInProgress ? "referral-item-in-progress" : "referral-item-completed"}
    >
      <div
        className="referrals-page__list-item-content"
        data-testid="referral-item-content"
      >
        {isInvitee ? (
          <>
            <span
              className="referrals-page__list-item-date"
              data-testid="referral-item-invited-by-label"
            >
              {t("referrals.item.invitedBy")}
            </span>
            <span
              className="referrals-page__list-item-name"
              data-testid="referral-item-inviter-name"
            >
              {t("referrals.item.userLabel")} {referral.invitedBy}
            </span>
          </>
        ) : (
          <>
            <span
              className="referrals-page__list-item-name"
              data-testid="referral-item-user-name"
            >
              {t("referrals.item.userLabel")} {referral.userUid}
            </span>
            <span
              className="referrals-page__list-item-date"
              data-testid="referral-item-signup-date"
            >
              {t("referrals.item.signedUp")} {formatDate(referral.createdDate)}
            </span>
          </>
        )}
      </div>

      <div className="referrals-page__list-item-progress-container">
        <ReferralItemProgressBar
          label={rewardComplete ? t("referrals.item.qualified") : undefined}
          currentProgress={status}
        />
        <div
          className={`referrals-page__list-item-reward-status` + (rewardComplete ? ` referrals-page__list-item-reward-status--completed` : "")}
          data-testid="referral-item-reward-status"
        >
          {t("referrals.item.reward")}
          {rewardComplete && (
            <Icon
              name="gift"
              size={20}
              className="referrals-page__progress-bar__icon"
              data-testid="referral-item-reward-icon"
            />
          )}
        </div>
      </div>
    </li>
  );
}
