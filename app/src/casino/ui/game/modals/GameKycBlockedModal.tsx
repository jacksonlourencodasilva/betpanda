import React from "react";
import KycBlockedModal from "../../../../core/kyc/KycBlockedModal";

interface Props {
  onClose: () => void;
}

/**
 * Casino "verify to continue" modal. Thin wrapper over the shared KycBlockedModal
 * that preserves the existing casino.* i18n keys (and any operator translations
 * keyed to them) so casino behaviour is unchanged.
 */
export default function GameKycBlockedModal(props: Props) {
  return (
    <KycBlockedModal
      onClose={props.onClose}
      titleKey="casino.kyc-blocked-title"
      bodyKey="casino.kyc-blocked"
      backKey="casino.back-to-lobby"
    />
  );
}
