import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  onBackToLobby: () => void;
}

export default function GameCurrencyNotSupportedModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onBackToLobby}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.currency-not-supported-title", undefined, "Currency not supported")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <div className={"alert alert-warning"}>{t("casino.currency-not-supported")}</div>
      </Modal.Body>
      <Modal.Footer>
        <a
          className={"btn btn-primary"}
          onClick={props.onBackToLobby}
        >
          {t("casino.back-to-lobby")}
        </a>
      </Modal.Footer>
    </Modal>
  );
}
