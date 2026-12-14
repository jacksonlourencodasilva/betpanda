/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { fetchAndParseContent } from "../../../contenful/ContentfulActions";
import { ContentModelName } from "../../../contenful/types";
import { LoginVerification } from "../../../http/protocol";
import { LoginStatus } from "../../../http/Types";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { Status as JourneyStatus } from "../../../journey/UserJourneyReducer";
import FormContainer from "../../../layout/FormContainer";
import Loader from "../../../layout/Loader";
import Title from "../../../layout/Title";
import { Spinner } from "../../../ui/Spinner";
import VerifyEmailForm from "../../../user/ui/VerifyEmailForm";
import { handleModalPath, resetVerifyProcess } from "../../../user/UserActions";
import ModalCloseBtn from "../ui/ModalCloseBtn";
import { ModalProps, PATH } from "../UserModalController";
import { isHomeScreen, setModalPath, useClickOutside } from "../utils";
import { KycFunctionType, KycStatus } from "../../../http/protocol";
import { useIsKycRequired } from "../../../core/kyc/useIsKycRequired";

const VerifyEmailModal = ({ ...rest }: Partial<ModalProps>) => {
  const { location, history, user, content, journey } = rest;
  const dispatch = useDispatch();
  const homeScreen = isHomeScreen();
  const ref = useRef(null);
  useClickOutside(ref, () => setModalPath({ path: undefined, history }));

  // Default language is set in contentful
  const [language] = useState(() => {
    try {
      return getContainer().getSettingsService().getActiveLocale().code;
    } catch (_) {
      return undefined;
    }
  });

  // Get Onboarding content
  useEffect(() => {
    if (content && content.global === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.GLOBAL, language) as any);
    }
    return () => {
      dispatch(resetVerifyProcess());
    };
  }, []);

  const userStatus = user && user.status;
  const kycStatus = user && user.user?.kycStatus;
  const isRejected = (kycStatus as KycStatus | undefined) === KycStatus.REJECTED;

  // KYC requirement for registration (NOT_STARTED via hook)
  const { isRequired: registrationKycRequired, openKycModal } = useIsKycRequired(KycFunctionType.REGISTRATION);

  const clearModal = useCallback(() => {
    dispatch(handleModalPath(false, false));
  }, [dispatch]);

  useEffect(() => {
    if (history && location) {
      const verificationRequired =
        userStatus == LoginStatus.VERIFICATION_REQUIRED ||
        userStatus == LoginStatus.MFA_VERIFICATION_REQUIRED ||
        userStatus == LoginStatus.MFA_VERIFICATION_ERROR;
      const hasVerificationLogin = user?.registration || user?.manualLoginRequest;
      const shouldShowKycModal = registrationKycRequired || isRejected;

      if (shouldShowKycModal) {
        openKycModal();
      } else if (userStatus === LoginStatus.LOGGED_IN) {
        if (location.search.includes(PATH.NEW_USER)) {
          // Only redirect to success if KYC is not required
          if (!registrationKycRequired && !isRejected) {
            setModalPath({ path: { type: PATH.REGISTER_SUCCESS, modal: PATH.MODAL_TYPE }, history });
          }
        } else {
          setModalPath({ path: undefined, history });
        }
      } else if (!verificationRequired && !hasVerificationLogin) {
        setModalPath({ path: undefined, history });
      }

      if (userStatus === LoginStatus.ACCEPT_TERMS_REQUIRED) {
        if (location.search.includes(PATH.NEW_USER)) {
          setModalPath({ path: { type: PATH.TERMS_CONDITION, modal: PATH.NEW_USER }, history });
        } else {
          setModalPath({ path: { type: PATH.TERMS_CONDITION, modal: PATH.MODAL_TYPE }, history });
        }
      }
    }

    return () => {
      if (userStatus === LoginStatus.LOGGED_IN || userStatus === LoginStatus.ACCEPT_TERMS_REQUIRED) {
        clearModal();
      }
    };
  }, [userStatus, location, history, kycStatus, registrationKycRequired]);

  const verification = user && user.manualLoginRequest?.verification === LoginVerification.PHONE;
  const LoadingSpinner = (
    <div
      id="sc"
      data-testid={PATH.VERIFY_EMAIL}
    >
      <Spinner />
    </div>
  );

  const isPhone = user?.manualLoginRequest?.verification == LoginVerification.PHONE;
  const isEmail = user?.manualLoginRequest?.verification == LoginVerification.EMAIL;

  if (!isPhone && !isEmail) {
    return (
      <div
        data-testid={PATH.VERIFY_EMAIL}
        className={`modal-wrapper ${PATH.VERIFY_EMAIL} ${!homeScreen ? "active" : null}`}
        ref={!homeScreen ? ref : null}
      >
        <div className="modal-container">
          <Modal.Body>
            <div className={"modal-loader-container"}>
              <Loader />
            </div>
          </Modal.Body>
        </div>
      </div>
    );
  }

  if (journey && journey?.status !== JourneyStatus.DONE) {
    return LoadingSpinner;
  }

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
            title={t("account." + (verification ? "verifyPhoneNumberTitle" : "verifyEmailTitle"))}
          />
          {user?.newDevice && <div className={"new-device"}>{t("account.new-device-title")}</div>}
        </Modal.Header>
        <Modal.Body>
          <FormContainer>
            <VerifyEmailForm />
          </FormContainer>
        </Modal.Body>
      </div>
    </div>
  );
};

export default VerifyEmailModal;
