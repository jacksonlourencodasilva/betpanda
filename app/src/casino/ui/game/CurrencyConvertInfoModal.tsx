import React, { useState } from "react";
import { Container, Modal, Row } from "react-bootstrap";
import { Exchange } from "../../../http/protocol";
import { t } from "../../../i18n";

import { BrandA } from "../../../ui/buttons/buttons";

export const CurrencyConvertInfoModal = (props: { exchange: Exchange }) => {
  const [show, setShow] = useState(true);
  const [checked, setChecked] = useState(false);
  const lsChecked: boolean = localStorage.getItem("readCCNote") === "true";
  return (
    <Modal
      size={"sm"}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      show={show && !lsChecked}
      backdrop={"static"}
      onHide={() => setShow(false)}
    >
      <Modal.Header closeButton>
        <h3>
          {props.exchange.local && props.exchange.local.code} {"⇄"} {props.exchange.provider && props.exchange.provider.code}
        </h3>
      </Modal.Header>
      <Modal.Body>
        <p>
          {t("casino.currency-convert-modal.message", {
            localName: (props.exchange.local && props.exchange.local.name) || "",
            providerName: (props.exchange.provider && props.exchange.provider.name) || "",
          })}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Container>
          <Row>
            <div style={{ margin: "0 auto", marginBottom: "1rem" }}>
              <input
                id={"understand"}
                type={"checkbox"}
                checked={checked}
                onClick={() => setChecked(!checked)}
              />
              <label htmlFor={"understand"}>&nbsp;&nbsp;{t("casino.currency-convert-modal.checkbox-label")}</label>
            </div>
          </Row>
          <Row>
            <div style={{ margin: "0 auto" }}>
              <BrandA
                className={"btn btn-cta full-width"}
                onClick={() => {
                  checked && localStorage.setItem("readCCNote", "true");
                  setShow(false);
                }}
              >
                {t("casino.currency-convert-modal.confirm-label")}
              </BrandA>
            </div>
          </Row>
        </Container>
      </Modal.Footer>
    </Modal>
  );
};

export default CurrencyConvertInfoModal;
