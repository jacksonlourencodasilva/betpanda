import React, { useEffect, useRef, useState } from "react";
import { Container, Modal, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useHistory } from "react-router";
import { t } from "../../../i18n";

import { PATH } from "../../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../../onboardingpage/modalview/utils";
import { AppState } from "../../../RootReducer";
import { BrandA, ModalBrandLink } from "../../../ui/buttons/buttons";

export const DemoPlayInfoModal = (props: { reminderInMinutes?: number }) => {
  const history = useHistory();
  const userModal = useSelector((app: AppState) => app.user.modal);
  const isExpanded = useSelector((app: AppState) => app.navigation.isSideMenuExpanded);
  const settings = useSelector((app: AppState) => app.settings.settings);

  const [show, setShow] = useState(true);
  const [remind, setRemind] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let reminder: any = useRef(null);

  useEffect(() => {
    return function cleanup() {
      clearTimeout(reminder);
    };
  }, []);

  return (
    <Modal
      size={"sm"}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      className={`layout-${settings?.menu?.settings?.position?.toLocaleLowerCase()}-modal expanded-${isExpanded}`}
      show={show}
      onHide={() => {
        setShow(false);

        if (props.reminderInMinutes) {
          reminder = setTimeout(() => {
            setRemind(true);
            setShow(true);
          }, props.reminderInMinutes * 60000);
        }
      }}
    >
      <Modal.Header closeButton>
        <h3
          id={"demo-play-title"}
          className={"demo-play-title"}
        >
          {!remind && t("casino.demo-play-modal.title")}
          {remind && t("casino.demo-play-modal.altTitle")}
        </h3>
      </Modal.Header>
      <Modal.Body>
        <p>
          {!remind && t("casino.demo-play-modal.message")}
          {remind && t("casino.demo-play-modal.altMessage")}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Container>
          {!remind && (
            <>
              <Row>
                <div style={{ margin: "0 auto 10px auto" }}>
                  <BrandA
                    className={"btn btn-cta"}
                    onClick={() => {
                      setShow(false);
                      if (props.reminderInMinutes) {
                        reminder = setTimeout(() => {
                          setRemind(true);
                          setShow(true);
                        }, props.reminderInMinutes * 60000);
                      }
                    }}
                  >
                    {t("casino.demo-play-modal.demo-play-button")}
                  </BrandA>
                </div>
              </Row>
              <Row>
                <div style={{ margin: "0 auto" }}>
                  <BrandA
                    className={"btn btn-secondary-popup register-link"}
                    onClick={() => {
                      setModalPath({ path: { type: PATH.REGISTRATION, modal: PATH.MODAL_TYPE }, history: history, options: userModal });
                    }}
                  >
                    {t("account.createAccount")}
                  </BrandA>
                </div>
              </Row>
            </>
          )}
          {remind && (
            <>
              <Row>
                <div style={{ margin: "0 auto 10px auto" }}>
                  <ModalBrandLink
                    className={"btn btn-cta"}
                    to={PATH.REGISTRATION}
                  >
                    {t("account.createAccount")}
                  </ModalBrandLink>
                </div>
              </Row>
              <Row>
                <div style={{ margin: "0 auto" }}>
                  <BrandA
                    className={"btn btn-secondary-popup"}
                    onClick={() => {
                      setShow(false);
                      if (props.reminderInMinutes) {
                        reminder = setTimeout(() => {
                          setRemind(true);
                          setShow(true);
                        }, props.reminderInMinutes * 60000);
                      }
                    }}
                  >
                    {t("casino.demo-play-modal.alt-demo-play-button")}
                  </BrandA>
                </div>
              </Row>
            </>
          )}
        </Container>
      </Modal.Footer>
    </Modal>
  );
};

export default DemoPlayInfoModal;
