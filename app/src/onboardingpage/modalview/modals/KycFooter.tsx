import { MetamapProgress } from "../../../temp/metamap.types";
import { BrandButton } from "../../../ui/buttons/buttons";
import { t } from "../../../i18n";
import { KycStatus } from "../../../http/protocol";

interface KycFooterProps {
  kycStatus: KycStatus | undefined;
  metamapProgress: MetamapProgress;
  onStartMetamap: () => void;
  onClose: () => void;
  onMetamapExit: () => void;
}

export default function KycFooter({ kycStatus, metamapProgress, onStartMetamap, onClose, onMetamapExit }: KycFooterProps): JSX.Element {
  if (kycStatus === KycStatus.NOT_STARTED) {
    return (
      <KycRequiredFooter
        metamapProgress={metamapProgress}
        onStartMetamap={onStartMetamap}
        onClose={onClose}
        onMetamapExit={onMetamapExit}
      />
    );
  }

  if (kycStatus === KycStatus.PENDING || kycStatus === KycStatus.REVIEW_NEEDED) {
    return (
      <FooterButton
        onClick={onClose}
        className="btn btn-cta mt-3"
        testId="kyc-pending-close-button"
        textKey="kycJourney.kycPending.button"
      />
    );
  }

  if (kycStatus === KycStatus.REJECTED) {
    return (
      <FooterButton
        onClick={onClose}
        className="btn btn-cta mt-3"
        testId="kyc-rejected-close-button"
        textKey="kycJourney.kycRejected.button"
      />
    );
  }

  return (
    <FooterButton
      onClick={onClose}
      className="btn btn-cta mt-3"
      testId="default-close-button"
      textKey="common.close"
    />
  );
}

function FooterButton({ onClick, className, testId, textKey }: { onClick: () => void; className: string; testId: string; textKey: string }): JSX.Element {
  return (
    <BrandButton
      className={className}
      onClick={onClick}
      data-testid={testId}
    >
      {t(textKey)}
    </BrandButton>
  );
}

function KycRequiredFooter({
  metamapProgress,
  onStartMetamap,
  onClose,
  onMetamapExit,
}: {
  metamapProgress: MetamapProgress;
  onStartMetamap: () => void;
  onClose: () => void;
  onMetamapExit: () => void;
}): JSX.Element {
  if (metamapProgress === MetamapProgress.NOT_STARTED) {
    return (
      <FooterButton
        onClick={onStartMetamap}
        className="btn btn-cta mt-3"
        testId="start-verification-button"
        textKey="kycJourney.kycRequired.button"
      />
    );
  }

  if (metamapProgress === MetamapProgress.EXITED) {
    return (
      <FooterButton
        onClick={onStartMetamap}
        className="btn btn-cta mt-3"
        testId="start-verification-button"
        textKey="kycJourney.kycFailed.button"
      />
    );
  }

  if (metamapProgress === MetamapProgress.COMPLETED) {
    return (
      <FooterButton
        onClick={onClose}
        className="btn btn-cta mt-3"
        testId="kyc-completed-close-button"
        textKey="kycJourney.kycPending.button"
      />
    );
  }

  return (
    <FooterButton
      onClick={onMetamapExit}
      className="btn btn-secondary mt-3"
      testId="cancel-verification-button"
      textKey="kycJourney.cancelVerification.button"
    />
  );
}
