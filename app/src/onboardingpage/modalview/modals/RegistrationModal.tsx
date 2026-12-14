import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { fetchAndParseContent } from "../../../contenful/ContentfulActions";
import { ContentModelName, DynamicModalContent } from "../../../contenful/types";
import { UserJourneyAndAttributes } from "../../../http/protocol";
import { LoginStatus } from "../../../http/Types";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { fetchJourneys } from "../../../journey/UserJourneyActions";
import { Status as JourneyStatus } from "../../../journey/UserJourneyReducer";
import Title from "../../../layout/Title";
import { Spinner } from "../../../ui/Spinner";
import { isRedirectToVerifyPrincipal } from "../../../user/ui/utils";
import { handleModalPath } from "../../../user/UserActions";
import { UserDetailsForm } from "../../UserDetailsForm";
import ModalCloseBtn from "../ui/ModalCloseBtn";
import ModalContent from "../ui/ModalContent";
import ModalNavigation from "../ui/ModalNavigation";
import { ModalProps, PATH } from "../UserModalController";
import { getDynamicContentByType, hasContent, isHomeScreen, setModalPath, useClickOutside } from "../utils";
import { KycFunctionType, KycStatus } from "../../../http/protocol";
import { useIsKycRequired } from "../../../core/kyc/useIsKycRequired";
import SsoList from "../../../sso/SsoList";

export function getRegistrationLoginPrincipals(journeyAndAttributes?: UserJourneyAndAttributes) {
  const principals = journeyAndAttributes?.journey?.userLoginPrincipals ?? [];
  const exclude = journeyAndAttributes?.journey?.registration?.exclude ?? [];
  return principals.filter((p) => !exclude.find((l) => l == p));
}

const RegistrationModal = ({ ...rest }: Partial<ModalProps>) => {
  const { history, user, content, journey } = rest;
  const homeScreen = isHomeScreen();
  const urlParams = new URLSearchParams(window.location.search);
  const isReferral = urlParams.get("isReferral") === "true";
  const dispatch = useDispatch();
  const [dynamicContent, setDynamicContent] = useState<Partial<DynamicModalContent>>({});
  const [displayContent, setDisplayContent] = useState<boolean>(false);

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

  // Get journey and onboarding content
  useEffect(() => {
    if (content && content.onboardingpage === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.ONBOARDINGPAGE, language) as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (journey && journey?.status === JourneyStatus.NONE) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchJourneys() as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey && journey.status]);

  useLayoutEffect(() => {
    if (content && content.onboardingpage && content.onboardingpage.dynamicContent && content.onboardingpage.dynamicContent.length !== 0) {
      if (hasContent(content.onboardingpage.dynamicContent, PATH.REGISTRATION)) {
        setDynamicContent(getDynamicContentByType(content.onboardingpage.dynamicContent, PATH.REGISTRATION));
        setDisplayContent(true);
      }
    } else {
      setDisplayContent(false);
    }
  }, [content]);

  // Redirect to right modal based on auth process.
  const userStatus = user && user.status;
  const kycStatus = user && user.user?.kycStatus;
  const isRejected = (kycStatus as KycStatus | undefined) === KycStatus.REJECTED;
  const verifyEmailStatus = user && user.verifyEmailStatus;

  // Compute verificationRequired based on user status (similar to LoginModal logic)
  const verificationRequired =
    userStatus == LoginStatus.VERIFICATION_REQUIRED || userStatus == LoginStatus.MFA_VERIFICATION_REQUIRED || userStatus == LoginStatus.MFA_VERIFICATION_ERROR;

  const { isRequired: registrationKycRequired, openKycModal } = useIsKycRequired(KycFunctionType.REGISTRATION);

  useEffect(() => {
    if (!history) {
      return;
    }
    const shouldShowKycModal = registrationKycRequired || isRejected;

    if (userStatus == LoginStatus.MANUAL_APPROVAL_REQUIRED) {
      setModalPath({ path: { type: PATH.MANUAL_APPROVAL }, history });
    } else if (verificationRequired && isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus)) {
      setModalPath({ path: { type: PATH.VERIFY_EMAIL, modal: PATH.NEW_USER }, history });
    } else if (shouldShowKycModal) {
      openKycModal();
    } else if (userStatus === LoginStatus.ACCEPT_TERMS_REQUIRED) {
      setModalPath({ path: { type: PATH.TERMS_CONDITION, modal: PATH.NEW_USER }, history });
    } else if (userStatus === LoginStatus.LOGGED_IN) {
      // Only redirect to success if verification and KYC are not required or already complete
      if (!isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus) && !registrationKycRequired && !isRejected) {
        setModalPath({ path: { type: PATH.REGISTER_SUCCESS, modal: PATH.MODAL_TYPE }, history });
      }
    }

    return () => {
      if (isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus)) {
        dispatch(handleModalPath(true, true));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, registrationKycRequired]);

  const LoadingSpinner = (
    <div
      id="sc"
      data-testid={PATH.REGISTRATION}
      ref={ref}
    >
      <Spinner />
    </div>
  );

  if (journey && journey?.status !== JourneyStatus.DONE) {
    return LoadingSpinner;
  }

  const journeyAndAttributes = journey && journey.journey;
  const titleText = isReferral ? t("onboardingPage.referralTitle") : t("onboardingPage.title");

  return (
    <div
      className={`modal-wrapper ${PATH.REGISTRATION} ${!homeScreen ? "active" : null}`}
      ref={!homeScreen ? ref : null}
    >
      {!homeScreen && <ModalCloseBtn onClick={() => setModalPath({ path: undefined, history })} />}
      {!homeScreen && displayContent && (
        <ModalContent
          title={dynamicContent.title}
          text={dynamicContent.text}
          image={dynamicContent.image}
          backgroundImage={dynamicContent.backgroundImage}
        />
      )}
      <div className="modal-container">
        <Modal.Header>
          <Title
            animate={true}
            title={titleText}
          />
        </Modal.Header>
        <Modal.Body>
          <UserDetailsForm
            verification={journeyAndAttributes?.journey?.registration?.verification}
            loginPrincipals={getRegistrationLoginPrincipals(journeyAndAttributes)}
            userAttributes={journeyAndAttributes?.userAttributes}
            formSteps={journeyAndAttributes?.journey?.registration?.formSteps ?? []}
          />
        </Modal.Body>
        <Modal.Footer>
          <ModalNavigation
            options={navigationOptions()}
            history={history}
          />
        </Modal.Footer>
        <SsoList />
      </div>
    </div>
  );
};

export default RegistrationModal;

const navigationOptions = () => {
  return [
    {
      locales: "account.login",
      beforeAndAfterLocales: ["account.loginBefore", "account.loginAfter"],
      type: PATH.LOGIN,
    },
  ];
};
