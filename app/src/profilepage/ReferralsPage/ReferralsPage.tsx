import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CopyInput } from "../../core/ui/molecules/CopyInput/CopyInput";
import { List } from "../../core/ui/molecules/List/List";
import { t } from "../../i18n";
import { getUserUid, getReferrals, getInvitationsMaxLimit } from "../../selectors/user-selectors";
import { getUserInvitationsMaxLimit, getUserReferrals } from "../../user/UserActions";
import { ReferralItem } from "./ReferralItem";
import { ReferralsInfo } from "./ReferralsInfo";
import { ReferralsSummary } from "./ReferralsSummary";
import "./ReferralsPage.scss";
import { ReferralBanner } from "./ReferralBanner";
import { fetchAndParseContent } from "../../contenful/ContentfulActions";
import { ContentModelName } from "../../contenful/types";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";

export function ReferralsPage() {
  const dispatch = useDispatch();
  const invitationsMaxLimit = useSelector(getInvitationsMaxLimit);
  const referrals = useSelector(getReferrals);
  const userUid = useSelector(getUserUid);
  const { banner } = useSelector((state: AppState) => state.contentful.referralsBanner) ?? {};
  const locale = getContainer().getSettingsService().getActiveLocale().code;

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(getUserReferrals() as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(getUserInvitationsMaxLimit() as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchAndParseContent(ContentModelName.REFERRALS_BANNER, locale) as any);
  }, [dispatch, locale]);

  const inProgressInvitations = referrals.invitations?.inProgress ?? [];
  const completedInvitations = referrals.invitations?.completed ?? [];
  const totalInvitations = inProgressInvitations.length + completedInvitations.length;
  const maxInvitationsLimit = invitationsMaxLimit?.invitationMaxLimitPerUser ?? 0;
  const hasReachedLimit = totalInvitations >= maxInvitationsLimit;
  const totalRewards = referrals.inviterDetails?.rewardStats?.totalRewards ?? 0;
  const totalFreeSpins = referrals.inviterDetails?.rewardStats?.totalFreeSpins ?? 0;
  const hasAnySummaryValue = totalRewards > 0 || totalFreeSpins > 0 || totalInvitations > 0;

  const getUrlValues = () => {
    if (hasReachedLimit) {
      return {
        displayValue: t("referrals.page.maxLimitReached"),
        copyValue: t("referrals.page.maxLimitReached"),
      };
    }

    const baseUrl = `${window.location.origin}/?referral=${userUid}`;
    const fullUrl = `${baseUrl}&type=registration&modal=user&isReferral=true`;

    return {
      displayValue: baseUrl, // Show only the base URL with referral parameter
      copyValue: fullUrl, // Copy the full URL with all parameters
    };
  };

  const { displayValue, copyValue } = getUrlValues();

  return (
    <div
      className="referrals-page"
      data-testid="referrals-page"
    >
      <div
        className="referrals-page__banner-container"
        data-testid="referrals-banner"
      >
        <ReferralBanner bannerUrl={banner?.fields.file.url} />
        <div
          className="referrals-page__copy-container"
          data-testid="referrals-copy-container"
        >
          <CopyInput
            disabled={hasReachedLimit}
            value={displayValue}
            copyValue={copyValue}
            buttonText={t("referrals.page.copyLink")}
            data-testid="referrals-copy-input"
          />
        </div>
      </div>

      <ReferralsInfo />

      {referrals.inviterDetails?.progress && (
        <div
          className="referrals-page__invitee-container"
          data-testid="referrals-invitee-section"
        >
          <ReferralItem
            isInvitee
            referral={referrals.inviterDetails.progress}
          />
        </div>
      )}

      <ReferralsSummary
        hasAnySummaryValue={hasAnySummaryValue}
        totalRewards={referrals.inviterDetails?.rewardStats?.totalRewards ?? 0}
        totalRewardsCurrency={referrals.inviterDetails?.rewardStats?.totalRewardsCurrency ?? ""}
        totalReferrals={totalInvitations}
        totalFreeSpins={referrals.inviterDetails?.rewardStats?.totalFreeSpins ?? 0}
      />

      {inProgressInvitations.length > 0 && (
        <div
          className="referrals-page__in-progress-container"
          data-testid="referrals-in-progress-section"
        >
          <h3
            className="referrals-page__list-title"
            data-testid="referrals-in-progress-title"
          >
            {t("referrals.page.inProgressTitle")}
          </h3>
          <List
            className="referrals-page__list"
            items={inProgressInvitations}
            renderItem={(referral, index) => (
              <ReferralItem
                key={`referral-item-${index}`}
                referral={referral}
                isInProgress
              />
            )}
            data-testid="referrals-in-progress-list"
          />
        </div>
      )}

      {completedInvitations.length > 0 && (
        <div
          className="referrals-page__completed-container content-four"
          data-testid="referrals-completed-section"
        >
          <h3
            className="referrals-page__list-title"
            data-testid="referrals-completed-title"
          >
            {t("referrals.page.completedTitle")}
          </h3>
          <List
            className="referrals-page__list"
            items={completedInvitations}
            renderItem={(referral, index) => (
              <ReferralItem
                key={`referral-item-${index}`}
                referral={referral}
                isCompleted
              />
            )}
            data-testid="referrals-completed-list"
          />
        </div>
      )}
    </div>
  );
}
