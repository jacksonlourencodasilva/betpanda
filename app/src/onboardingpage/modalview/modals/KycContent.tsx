import { KycStatus } from "../../../http/protocol";
import { t } from "../../../i18n";

interface KycContentProps {
  kycStatus: KycStatus | undefined;
}

export default function KycContent({ kycStatus }: KycContentProps) {
  switch (kycStatus) {
    case KycStatus.NOT_STARTED:
      return (
        <div
          className="kyc-start-view text-center"
          data-testid="kyc-required-content"
        >
          <p data-testid="kyc-required-description-1">{t("kycJourney.kycRequired.description1")}</p>
          <p data-testid="kyc-required-description-2">{t("kycJourney.kycRequired.description2")}</p>
        </div>
      );

    case KycStatus.PENDING:
    case KycStatus.REVIEW_NEEDED:
      return (
        <div
          className="kyc-start-view text-center"
          data-testid="kyc-pending-content"
        >
          <p data-testid="kyc-pending-description-1">{t("kycJourney.kycPending.description1")}</p>
          <p data-testid="kyc-pending-description-2">{t("kycJourney.kycPending.description2")}</p>
        </div>
      );

    case KycStatus.REJECTED:
      return (
        <div
          className="kyc-start-view text-center"
          data-testid="kyc-rejected-content"
        >
          <p data-testid="kyc-rejected-description-1">{t("kycJourney.kycRejected.description1")}</p>
          <p data-testid="kyc-rejected-description-2">{t("kycJourney.kycRejected.description2")}</p>
        </div>
      );

    default:
      return null;
  }
}
