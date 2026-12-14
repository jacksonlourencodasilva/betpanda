import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../i18n";
import ProfileMetamapComponent from "../../profilepage/ProfileMetamapComponent";

interface Props {
  onClose: () => void;
  // Optional i18n key overrides so an existing vertical (e.g. casino) can keep
  // its established keys/operator translations while sharing this presentation.
  titleKey?: string;
  bodyKey?: string;
  backKey?: string;
}

/**
 * Vertical-neutral "verify to continue" modal shown when a launch is blocked by
 * a pending KYC verification. Mirrors the casino GameKycBlockedModal structure
 * but uses vertical-neutral i18n keys so it can be reused by sportsbook and poker.
 */
export default function KycBlockedModal(props: Props) {
  const titleKey = props.titleKey ?? "kyc.blocked-title";
  const bodyKey = props.bodyKey ?? "kyc.blocked-body";
  const backKey = props.backKey ?? "kyc.back";

  return (
    <Modal
      show={true}
      onHide={props.onClose}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t(titleKey, undefined, "Verification required")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>
          {t(
            bodyKey,
            undefined,
            "We need to verify your identity before you are allowed to play. Please complete the KYC verification process in order to play.",
          )}
        </p>
        <ProfileMetamapComponent />
      </Modal.Body>
      <Modal.Footer>
        <a
          className={"btn btn-primary"}
          onClick={props.onClose}
        >
          {t(backKey, undefined, "Back to Lobby")}
        </a>
      </Modal.Footer>
    </Modal>
  );
}
