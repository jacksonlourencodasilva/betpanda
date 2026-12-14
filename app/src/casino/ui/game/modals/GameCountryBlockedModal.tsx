import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  onClose: () => void;
}

export default function GameCountryBlockedModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onClose}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.country-blocked-title", undefined, "Game not available")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>{t("casino.country-blocked")}</p>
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
