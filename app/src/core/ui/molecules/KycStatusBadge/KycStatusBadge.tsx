import { Icon } from "../../atoms/Icon/Icon";
import { t } from "../../../../i18n";
import "./KycStatusBadge.scss";

export type KycStatusBadgeVariant = "pending" | "verified" | "rejected";

interface VariantLabels {
  label: string;
  helptext?: string;
}

// The block/element/modifier classes and data-testids below are the operator
// skinning surface — operators target them directly, so renaming any of them is
// a coordinated migration with the nano-skins repo, not a free internal change.
// See docs/kyc-badge-skin-contract.md.

// .spinner-border is the shared global spinner (its animation lives in
// index.scss); the BEM class only carries this badge's sizing.
const PendingSpinner = () => <div className="kyc-status-badge__spinner spinner-border" />;

// Factories so only the active variant's icon is instantiated per render.
const iconByVariant: Record<KycStatusBadgeVariant, () => JSX.Element> = {
  pending: PendingSpinner,
  verified: () => (
    <Icon
      name="checkmark"
      className="kyc-status-badge__icon"
      data-testid="profile-kyc-icon"
    />
  ),
  rejected: () => (
    <Icon
      name="close"
      className="kyc-status-badge__icon"
      data-testid="profile-kyc-icon"
    />
  ),
};

// Labels are lazy so only the active variant's t() lookups run, and they stay
// reactive to language changes — which a render-time-frozen memo would not be.
const labelsByVariant: Record<KycStatusBadgeVariant, () => VariantLabels> = {
  pending: () => ({
    label: t("metamap.pending", undefined, "Verification in progress"),
    helptext: t("metamap.pendingHelpText", undefined, "This usually takes a few minutes."),
  }),
  verified: () => ({
    label: t("metamap.verified", undefined, "Verified account"),
  }),
  rejected: () => ({
    label: t("metamap.rejected", undefined, "Verification failed"),
    helptext: t("metamap.rejectedHelpText", undefined, "Please try again or contact support."),
  }),
};

/**
 * KycStatusBadge — presentational badge for the three terminal KYC states.
 *
 * `NotStarted` is deliberately not a variant here: it is a call-to-action
 * button, not a status badge, and keeps its own markup in the caller.
 */
export const KycStatusBadge = ({ variant }: { variant: KycStatusBadgeVariant }): JSX.Element => {
  const icon = iconByVariant[variant]();
  const { label, helptext } = labelsByVariant[variant]();

  return (
    <div
      className="kyc-status-badge"
      data-testid={`profile-kyc-${variant}`}
    >
      <div className={`kyc-status-badge__status kyc-status-badge__status--${variant}`}>
        {icon}
        <span className="kyc-status-badge__label">{label}</span>
      </div>
      {helptext && <span className={`kyc-status-badge__helptext kyc-status-badge__helptext--${variant}`}>{helptext}</span>}
    </div>
  );
};

export default KycStatusBadge;
