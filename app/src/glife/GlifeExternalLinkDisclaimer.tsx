import { Modal } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";
import { t } from "../i18n";
import { setCustomContext, setPopupStatus } from "../popup/PopupActions";
import { PopupStatus } from "../popup/PopupReducer";
import { AppState } from "../RootReducer";
import { BrandButton } from "../ui/buttons/buttons";
import { OneTimeTokenStatus } from "./useGlifeOpenExternalLink";

const GlifeExternalLinkDisclaimer = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const setHasUserClickedConfirm = () => dispatch(setCustomContext({ hasUserClickedConfirm: true }));
  const isOneTimeTokenSuccess = useSelector((state: AppState) => state.popup?.customContext?.oneTimeTokenStatus === OneTimeTokenStatus.SUCCESS);
  const status = useSelector((state: AppState) => state.popup.popupStatus);
  const hasModalOpen = new URLSearchParams(location.search).has("type");
  const close = () => {
    dispatch(setPopupStatus(PopupStatus.HIDDEN));
  };

  return (
    <Modal
      show={status === PopupStatus.GLIFE_EXTERNAL_LINK_DISCLAIMER && !hasModalOpen}
      onHide={() => close()}
      aria-labelledby="contained-modal-title-vcenter"
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center", marginBottom: "1rem" }}>{t("glife.disclaimer.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="promoteModalBody">
        <p>{t("glife.disclaimer.notice")}</p> <p>{t("glife.disclaimer.proceed")}</p>
        <BrandButton
          className="btn btn-cta full-width"
          disabled={!isOneTimeTokenSuccess}
          onClick={() => setHasUserClickedConfirm()}
        >
          {t("common.continue")}
        </BrandButton>
      </Modal.Body>
    </Modal>
  );
};

export default GlifeExternalLinkDisclaimer;
