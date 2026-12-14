import React from "react";
import { useSsoContext } from "./SsoContext";
import { Modal } from "react-bootstrap";
import { isMobile } from "react-device-detect";
import { BrandButton } from "../ui/buttons/buttons";
import { getSsoErrorMessage } from "./ssoUtils";
import Title from "../layout/Title";
import ModalCloseBtn from "../onboardingpage/modalview/ui/ModalCloseBtn";
import { t } from "../i18n";

export const SsoResponseMessageDialog = () => {
  const { ssoResponseStatus, setSsoResponseStatus } = useSsoContext();

  if (ssoResponseStatus === null) {
    return null;
  }
  return (
    <div className={"modal-root"}>
      <Modal
        show={true}
        onHide={() => setSsoResponseStatus(null)}
        size="lg"
        dialogClassName={`user-modal  ${!isMobile ? "desktop" : "mobile"}`}
        centered
      >
        <ModalCloseBtn onClick={() => setSsoResponseStatus(null)} />

        <div
          className="modal-wrapper p-1 pt-4 d-flex flex-column justify-content-center align-items-center"
          id="sso-response-message-dialog"
        >
          <Modal.Header className="p-0">
            <Title
              animate={true}
              title={t("forms.sso.authentication-failed")}
            />
          </Modal.Header>
          <Modal.Body>
            <div>{getSsoErrorMessage(ssoResponseStatus?.status, ssoResponseStatus?.message)}</div>
          </Modal.Body>
          <Modal.Footer>
            <BrandButton
              className={`btn btn-cta full-width mt-3`}
              onClick={() => setSsoResponseStatus(null)}
            >
              {t("forms.sso.close")}
            </BrandButton>
          </Modal.Footer>
        </div>
      </Modal>
    </div>
  );
};
