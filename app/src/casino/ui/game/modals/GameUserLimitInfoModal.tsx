import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  amount: number;
  onBackToLobby: () => void;
  onContinue: () => void;
}

export default function GameUserLimitInfoModal(props: Props) {
  return (
    <Modal
      show={true}
      onHide={props.onContinue}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center" }}>{t("casino.user-limit-title", undefined, "Game limit for this title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ textAlign: "center" }}>
        <p>{t("casino.user-limit-info", { amount: props.amount }, `You have a game limit of €${props.amount} (EUR value) on this game`)}</p>
      </Modal.Body>
      <Modal.Footer>
        <a
          className={"btn btn-primary"}
          onClick={props.onBackToLobby}
        >
          {t("casino.back-to-lobby")}
        </a>
        <a
          className={"btn btn-cta"}
          onClick={props.onContinue}
        >
          {t("common.continue")}
        </a>
      </Modal.Footer>
    </Modal>
  );
}
