import { Modal, Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";
import { t } from "../i18n";
import { setPopupStatus } from "../popup/PopupActions";
import { PopupStatus } from "../popup/PopupReducer";
import { AppState } from "../RootReducer";
import { BrandButton } from "../ui/buttons/buttons";
import { GLIFE_SIGNUP_STATUS, useGlifeDeferredSignup } from "./useGlifeDeferredSignup";

const GlifeTopupDisclaimer = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const status = useSelector((state: AppState) => state.popup.popupStatus);
  const hasModalOpen = new URLSearchParams(location.search).has("type");
  const { signupStatus, handleTopup } = useGlifeDeferredSignup();
  const close = () => {
    dispatch(setPopupStatus(PopupStatus.HIDDEN));
  };
  const isLoading = signupStatus === GLIFE_SIGNUP_STATUS.LOADING;
  const isError = signupStatus === GLIFE_SIGNUP_STATUS.ERROR;

  return (
    <Modal
      show={status === PopupStatus.GLIFE_TOPUP_DISCLAIMER && !hasModalOpen}
      onHide={() => close()}
      aria-labelledby="contained-modal-title-vcenter"
      size="lg"
    >
      <Modal.Header closeButton>
        <Modal.Title style={{ textAlign: "center", marginBottom: "1rem" }}>{t("glife.disclaimer.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="promoteModalBody">
        <p>{t("glife.disclaimer.topup-notice")}</p>
        <BrandButton
          className="btn btn-cta full-width"
          onClick={() => handleTopup({ onSuccess: close })}
          disabled={isLoading}
        >
          {isLoading ? (
            <Spinner
              animation="border"
              variant="light"
            />
          ) : (
            t("glife.disclaimer.topup-cta-button")
          )}
        </BrandButton>
        {isError && <p className="text-danger text-center">{t("glife.disclaimer.topup-error")}</p>}
      </Modal.Body>
    </Modal>
  );
};

export default GlifeTopupDisclaimer;
