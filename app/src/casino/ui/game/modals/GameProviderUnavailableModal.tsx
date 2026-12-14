import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  onClose: () => void;
}

function GameProviderUnavailableModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onClose}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.provider-unavailable-title", undefined, "Game not available")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>{t("casino.provider-unavailable", undefined, "This game is currently unavailable. Please try again later.")}</p>
      </Modal.Body>
      <Modal.Footer>
        <a
          className={"btn btn-primary"}
          onClick={props.onClose}
        >
          {t("casino.back-to-lobby")}
        </a>
      </Modal.Footer>
    </Modal>
  );
}

export default GameProviderUnavailableModal;
