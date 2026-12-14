import "./styles/ModalStyle.scss";
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { RouteComponentProps, useHistory, useLocation } from "react-router";
import { ContentfulState } from "../../contenful/ContentfulReducer";
import { UserJourneyState } from "../../journey/UserJourneyReducer";
import { AppState, useAppDispatch, useAppSelector } from "../../RootReducer";
import { handleModalPath } from "../../user/UserActions";
import { UserState } from "../../user/UserReducer";
import { ManualApprovalModal } from "./ManualApprovalModal";
import ModalBoundary from "./ModalBoundary";
import ModalRoute from "./ModalRoute";
import LoginModal from "./modals/LoginModal";
import RecoverPasswordModal from "./modals/RecoverPasswordModal";
import RegisterSuccessModal from "./modals/RegisterSuccessModal";
import RegistrationModal from "./modals/RegistrationModal";
import TermsAndConditionModal from "./modals/TermsAndConditionModal";
import VerifyEmailModal from "./modals/VerifyEmailModal";
import KycModal from "./modals/KycModal";
import { TermsOfUseModal } from "./modals/TermsOfUseModal";
import { PublicProfileModal } from "./modals/PublicProfileModal";
import { removeModalSearchParams, setModalPath } from "./utils";
import { useFeatureFlag, FeatureFlags } from "../../core/feature-flags/FeatureFlagContext";

export enum PATH {
  LOGIN = "login",
  REGISTRATION = "registration",
  RECOVER = "recover",
  VERIFY_EMAIL = "verify",
  REGISTER_SUCCESS = "success",
  TERMS_CONDITION = "terms",
  NEW_USER = "new-user",
  MODAL_TYPE = "user",
  MODE = "app",
  MANUAL_APPROVAL = "manual-approval",
  KYC = "kyc-verification",
  TERMS_OF_USE = "terms-of-use",
  PUBLIC_PROFILE = "public-profile",
}

export interface ModalProps extends Partial<RouteComponentProps> {
  user: UserState;
  content: Partial<ContentfulState>;
  journey: UserJourneyState;
  verificationRequired: React.Dispatch<React.SetStateAction<boolean>>;
  modalType: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalController = () => {
  const location = useLocation();
  const history = useHistory();
  const user = useSelector((app: AppState) => app.user);
  const journey = useSelector((app: AppState) => app.journey);
  const { onboardingpage, global, contentModelStatus, isFetching } = useSelector((app: AppState) => app.contentful);
  const isLoggedIn = useSelector((app: AppState) => app.user.user?.loggedIn);
  const isNewUser = useAppSelector((app) => app.user.modal?.newUser);
  const dispatch = useAppDispatch();
  const isPublicProfileEnabled = useFeatureFlag(FeatureFlags.PUBLIC_PROFILE);

  const content = { onboardingpage, global, contentModelStatus, isFetching };

  const getPath = (str: string) => {
    const searchParams = new URLSearchParams(str);
    const type = searchParams.get("type");
    return type;
  };

  const path = getPath(location.search);

  // Define modals that should not show to logged-in users
  const authRestrictedModals = [PATH.LOGIN, PATH.REGISTRATION, PATH.RECOVER];

  const cleanModalParamsFromUrl = () => {
    if (location.search) {
      const cleanedSearchParams = removeModalSearchParams(new URLSearchParams(location.search));

      history.replace({
        pathname: location.pathname,
        search: cleanedSearchParams,
      });
    }
  };

  // An SSO login or registration can create the account, and the login/registration modal is
  // removed as soon as the player is logged in, so the welcome for a new account is opened here.
  const showRegisterSuccess = (path === PATH.LOGIN || path === PATH.REGISTRATION) && isLoggedIn === true && isNewUser;

  useEffect(() => {
    if (showRegisterSuccess) {
      setModalPath({ path: { type: PATH.REGISTER_SUCCESS, modal: PATH.MODAL_TYPE }, history });
    }
  }, [showRegisterSuccess, history]);

  // Cleared only once the welcome is on screen: clearing it earlier lets a render that still sees
  // the login path close the modal before the navigation to the welcome lands.
  useEffect(() => {
    if (path === PATH.REGISTER_SUCCESS && isNewUser) {
      dispatch(handleModalPath(false, false));
    }
  }, [path, isNewUser, dispatch]);

  // Block auth modals while logged in (clean the URL) or while auth state is still
  // loading (loggedIn === undefined) to avoid flickering the login modal on PWA
  // cold start.
  if (authRestrictedModals.includes(path as PATH) && isLoggedIn !== false) {
    if (isLoggedIn === true && !showRegisterSuccess) {
      cleanModalParamsFromUrl();
    }
    return null;
  }

  if (path === PATH.KYC && !user?.manualLoginRequest) {
    cleanModalParamsFromUrl();
    return null;
  }

  return (
    <ModalBoundary>
      <ModalRoute
        user={user}
        content={content}
        journey={journey}
        history={history}
        location={location}
      >
        {(() => {
          switch (path) {
            case PATH.LOGIN:
              return <LoginModal />;
            case PATH.MANUAL_APPROVAL:
              return <ManualApprovalModal />;
            case PATH.REGISTRATION:
              return <RegistrationModal />;
            case PATH.RECOVER:
              return <RecoverPasswordModal />;
            case PATH.VERIFY_EMAIL:
              return <VerifyEmailModal />;
            case PATH.REGISTER_SUCCESS:
              return <RegisterSuccessModal />;
            case PATH.TERMS_CONDITION:
              return <TermsAndConditionModal />;
            case PATH.KYC:
              return <KycModal />;
            case PATH.TERMS_OF_USE:
              return <TermsOfUseModal />;
            case PATH.PUBLIC_PROFILE:
              return isPublicProfileEnabled ? <PublicProfileModal /> : null;
            default:
              return null;
          }
        })()}
      </ModalRoute>
    </ModalBoundary>
  );
};

export default ModalController;
