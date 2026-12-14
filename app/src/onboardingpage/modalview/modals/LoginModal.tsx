import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { fetchAndParseContent } from "../../../contenful/ContentfulActions";
import { ContentModelName, DynamicModalContent } from "../../../contenful/types";
import { LoginStatus } from "../../../http/Types";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { Status as JourneyStatus } from "../../../journey/UserJourneyReducer";
import Title from "../../../layout/Title";
import LoginForm from "../../../ui/LoginForm";
import { Spinner } from "../../../ui/Spinner";
import { isRedirectToVerifyPrincipal, usePrevious } from "../../../user/ui/utils";
import { fetchUserInfo, handleModalPath, resetMfa } from "../../../user/UserActions";
import { loginErrorFallback } from "../../../user/loginErrorMessages";
import ModalCloseBtn from "../ui/ModalCloseBtn";
import ModalContent from "../ui/ModalContent";
import ModalNavigation from "../ui/ModalNavigation";
import { ModalProps, PATH } from "../UserModalController";
import { getDynamicContentByType, hasContent, hasPendingLoginRequest, isHomeScreen, setModalPath, useClickOutside } from "../utils";
import { KycFunctionType, KycStatus } from "../../../http/protocol";
import { useIsKycRequired } from "../../../core/kyc/useIsKycRequired";
import SsoList from "../../../sso/SsoList";

const LoginModal = (props: Partial<ModalProps>) => {
  const { history, user, content, journey } = props;
  const homeScreen = isHomeScreen();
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

  // Get contentful content
  useEffect(() => {
    if (content && content.onboardingpage === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.ONBOARDINGPAGE, language) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.SIDE_MENU_CONTENT, language) as any);
    }
    if (content && content.global === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.GLOBAL) as any);
    }
    if (user && user.user === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchUserInfo() as any);
    }
    dispatch(resetMfa());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Change content based on language
  const prevLanguage = usePrevious(language);
  useEffect(() => {
    if (language) {
      if (language !== prevLanguage) {
        fetchAndParseContent(ContentModelName.ONBOARDINGPAGE, language);
        fetchAndParseContent(ContentModelName.GLOBAL, language);
      }
    }
  }, [language, prevLanguage]);

  useLayoutEffect(() => {
    if (content && content.onboardingpage && content.onboardingpage.dynamicContent && content.onboardingpage.dynamicContent.length !== 0) {
      if (hasContent(content.onboardingpage.dynamicContent, PATH.LOGIN)) {
        setDynamicContent(getDynamicContentByType(content.onboardingpage.dynamicContent, PATH.LOGIN));
        setDisplayContent(true);
      }
    } else {
      setDisplayContent(false);
    }
  }, [content]);

  const userStatus = user && user.status;
  const kycStatus = user && user.user?.kycStatus;
  const verifyEmailStatus = user && user.verifyEmailStatus;
  const isRejected = (kycStatus as KycStatus | undefined) === KycStatus.REJECTED;

  // Compute verificationRequired based on user status
  const verificationRequired =
    userStatus == LoginStatus.VERIFICATION_REQUIRED || userStatus == LoginStatus.MFA_VERIFICATION_REQUIRED || userStatus == LoginStatus.MFA_VERIFICATION_ERROR;

  const { isRequired: registrationKycRequired, openKycModal } = useIsKycRequired(KycFunctionType.REGISTRATION);

  useEffect(() => {
    if (userStatus === LoginStatus.MANUAL_APPROVAL_REQUIRED) {
      setModalPath({ path: { type: PATH.MANUAL_APPROVAL }, history });
      return;
    }

    if (!history) {
      return;
    }

    // A KYC-pending profile can also arrive from session restore, or outlive an exited Metamap, with no
    // credentials behind it. Metamap completion replays the pending login request, so sending the player
    // to KYC then either closes this modal or ends in a login that cannot succeed; show the form instead.
    const shouldShowKycModal = (registrationKycRequired || isRejected) && hasPendingLoginRequest(user?.manualLoginRequest);

    if (verificationRequired && isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus)) {
      setModalPath({ path: { type: PATH.VERIFY_EMAIL, modal: PATH.MODAL_TYPE }, history });
    } else if (shouldShowKycModal) {
      openKycModal();
    } else if (userStatus === LoginStatus.ACCEPT_TERMS_REQUIRED) {
      setModalPath({ path: { type: PATH.TERMS_CONDITION, modal: PATH.MODAL_TYPE }, history });
    } else if (userStatus === LoginStatus.LOGGED_IN) {
      setModalPath({ path: undefined, history });
    }

    return () => {
      if (isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus)) {
        dispatch(handleModalPath(true, false));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, registrationKycRequired]);

  const LoadingSpinner = (
    <div
      className="modal-wrapper"
      id="sc"
      data-testid={PATH.LOGIN}
    >
      <Spinner />
    </div>
  );

  if (journey && journey?.status !== JourneyStatus.DONE) {
    return LoadingSpinner;
  }

  return (
    <div
      className={`modal-wrapper ${PATH.LOGIN} ${!homeScreen ? "active" : null}`}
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
            title={t("onboardingPage.loginText")}
          />
        </Modal.Header>
        <Modal.Body>
          {user?.loginErrorMessageKey && (
            <div
              className="alert alert-danger"
              role="alert"
            >
              {t(user.loginErrorMessageKey, undefined, loginErrorFallback(user.loginErrorMessageKey))}
            </div>
          )}
          <LoginForm homescreen={homeScreen} />
        </Modal.Body>
        <Modal.Footer>
          <ModalNavigation
            history={history}
            options={navigationOptions()}
          />
        </Modal.Footer>
        <SsoList />
      </div>
    </div>
  );
};

export default LoginModal;

// Send link options to ModalNavigation component
const navigationOptions = () => {
  return [
    {
      locales: "account.createAccount",
      beforeAndAfterLocales: ["account.createAccountBefore", "account.createAccountAfter"],
      type: PATH.REGISTRATION,
    },
    {
      locales: "onboardingPage.recoverPassword",
      beforeAndAfterLocales: ["onboardingPage.recoverPasswordBefore", "onboardingPage.recoverPasswordAfter"],
      type: PATH.RECOVER,
    },
  ];
};
