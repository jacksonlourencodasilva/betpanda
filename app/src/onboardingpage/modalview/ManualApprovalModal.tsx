import { useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { useHistory } from "react-router-dom";
import { t } from "../../i18n";
import Title from "../../layout/Title";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { BrandButton } from "../../ui/buttons/buttons";
import { CHAT_OPENED, openFreshChat } from "../../ui/FreshChatWidget";
import { clearManualApprovalRequired } from "../../user/UserActions";
import ModalCloseBtn from "./ui/ModalCloseBtn";
import { PATH } from "./UserModalController";
import { isHomeScreen, setModalPath } from "./utils";

export const ManualApprovalModal = () => {
  const dispatch = useAppDispatch();
  const homeScreen = isHomeScreen();
  const history = useHistory();
  const ref = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const freshChatEnabled = useAppSelector((state) => state.settings?.settings?.freshChatEnabled);

  useEffect(() => {
    const listener = (event: MessageEvent<string>): void => {
      if (event.origin === window.location.origin && event.data === CHAT_OPENED) {
        dispatch(clearManualApprovalRequired());
        setModalPath({ path: undefined, history });
      }
    };
    window.addEventListener("message", listener);
    return () => {
      window.removeEventListener("message", listener);
    };
  }, [dispatch, history]);
  const requestApproval = async (): Promise<void> => {
    setSubmitting(true);
    // A successful open closes this modal through the chat-opened message; a failed one must hand the button back for a retry.
    const opened = await openFreshChat();
    if (!opened) {
      setSubmitting(false);
    }
  };
  return (
    <div
      className={`modal-wrapper ${PATH.VERIFY_EMAIL} ${!homeScreen ? "active" : null}`}
      ref={!homeScreen ? ref : null}
    >
      {!homeScreen && <ModalCloseBtn onClick={() => setModalPath({ path: undefined, history })} />}
      <div className="modal-container">
        <Modal.Header>
          <Title
            animate={true}
            title={t("user.manual-approval.title")}
          />
        </Modal.Header>
        <Modal.Body>
          <div className={"manual-approval"}>
            <div className={"manual-approval-text"}>{t("user.manual-approval.text")}</div>
            {freshChatEnabled && (
              <BrandButton
                loading={submitting}
                className={"btn btn-cta"}
                data-testid="manual-approval-request-button"
                onClick={() => void requestApproval()}
              >
                {t("user.manual-approval.button")}
              </BrandButton>
            )}
          </div>
        </Modal.Body>
      </div>
    </div>
  );
};
