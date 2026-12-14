import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  onClose: () => void;
}

export default function GameUserLimitBlockedModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onClose}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.user-limit-blocked", undefined, "You can't play this game at the moment")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>{t("casino.user-limit-blocked", undefined, "You can't play this game at the moment")}</p>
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
