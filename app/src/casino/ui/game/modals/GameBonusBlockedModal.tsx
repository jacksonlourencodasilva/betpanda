import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  onClose: () => void;
}

export default function GameBonusBlockedModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onClose}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.bonus-blocked-title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>{t("casino.bonus-blocked")}</p>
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
