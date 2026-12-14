import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppState } from "../../../RootReducer";
import { useHistory } from "react-router-dom";
import { isHomeScreen, setModalPath } from "../utils";
import { Modal } from "react-bootstrap";
import ModalCloseBtn from "../ui/ModalCloseBtn";
import Title from "../../../layout/Title";
import { PATH } from "../UserModalController";
import MetamapComponentWrapper from "../../../temp/MetamapComponent";
import { t } from "../../../i18n";
import { MetamapProgress } from "../../../temp/metamap.types";
import KycContent from "./KycContent";
import KycFooter from "./KycFooter";
import { KycStatus, ManualLoginRequest } from "../../../http/protocol";
import { login, setManualLoginRequest } from "../../../user/UserActions";
import { getManualLoginRequest } from "../../../selectors/user-selectors";

export default function KycModal() {
  const user = useSelector((app: AppState) => app.user);
  const history = useHistory();
  const homeScreen = isHomeScreen();
  const kycStatus = user.user?.kycStatus;
  const dispatch = useDispatch();
  const manualLoginRequest = useSelector((app: AppState) => getManualLoginRequest(app));
  const [metamapProgress, setMetamapProgress] = useState<MetamapProgress>(MetamapProgress.NOT_STARTED);

  // Real handlers for production
  const handleMetamapCompleted = () => {
    setMetamapProgress(MetamapProgress.COMPLETED);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(login(manualLoginRequest as ManualLoginRequest) as any);
  };

  const handleMetamapExited = () => {
    setMetamapProgress(MetamapProgress.EXITED);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(setManualLoginRequest({}) as any);
  };

  // Real Metamap start
  const startMetamap = () => {
    setMetamapProgress(MetamapProgress.STARTED);
  };
  const handleClose = () => {
    setModalPath({ path: undefined, history });
  };

  const modalTitle = () => {
    // Show pending title after successful Metamap completion
    if (metamapProgress === MetamapProgress.COMPLETED && kycStatus !== KycStatus.PENDING && kycStatus !== KycStatus.REVIEW_NEEDED) {
      return t("kycJourney.kycPending.title");
    }

    switch (kycStatus) {
      case KycStatus.NOT_STARTED:
        return t("kycJourney.kycRequired.title");
      case KycStatus.PENDING:
      case KycStatus.REVIEW_NEEDED:
        return t("kycJourney.kycPending.title");
      case KycStatus.REJECTED:
        return t("kycJourney.kycRejected.title");
      default:
        return "";
    }
  };

  return (
    <div
      className={`modal-wrapper ${PATH.KYC} kyc-modal ${!homeScreen ? "active" : null}`}
      data-testid="kyc-modal-wrapper"
    >
      {!homeScreen && (
        <ModalCloseBtn
          onClick={handleClose}
          data-testid="modal-close-button"
        />
      )}

      <div
        className="modal-container"
        data-testid="kyc-modal-container"
      >
        <Modal.Header>
          <Title
            animate={true}
            title={modalTitle()}
          />
        </Modal.Header>

        <Modal.Body>
          {metamapProgress === MetamapProgress.STARTED && (
            <MetamapComponentWrapper
              clicked={metamapProgress === MetamapProgress.STARTED}
              exited={handleMetamapExited}
              completed={handleMetamapCompleted}
              user={user?.user || {}}
            />
          )}
          {metamapProgress === MetamapProgress.COMPLETED && kycStatus !== KycStatus.PENDING && kycStatus !== KycStatus.REVIEW_NEEDED && (
            <div
              className="kyc-start-view text-center"
              data-testid="kyc-completed-content"
            >
              <p data-testid="kyc-completed-description-1">{t("kycJourney.kycPending.description1")}</p>
              <p data-testid="kyc-completed-description-2">{t("kycJourney.kycPending.description2")}</p>
            </div>
          )}
          {metamapProgress !== MetamapProgress.STARTED &&
            (metamapProgress !== MetamapProgress.COMPLETED || kycStatus === KycStatus.PENDING || kycStatus === KycStatus.REVIEW_NEEDED) && (
              <KycContent kycStatus={kycStatus} />
            )}
        </Modal.Body>

        <Modal.Footer>
          <KycFooter
            kycStatus={kycStatus}
            metamapProgress={metamapProgress}
            onStartMetamap={startMetamap}
            onClose={handleClose}
            onMetamapExit={handleMetamapExited}
          />
        </Modal.Footer>
      </div>
    </div>
  );
}
