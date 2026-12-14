import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useHistory } from "react-router";
import { ErrorPageTypes } from "../errorpage/ErrorPage";
import useGlifeCommunication, { userDidNotConsentDataSharingError } from "../glife/useGlifeCommunication";
import { AppContext, AppMode, LoginResponseStatus, UserInfo } from "../http/protocol";
import { useGetQueryParamValues } from "../onboardingpage/modalview/utils";
import { setAppContext } from "../settings/SettingsActions";
import { fetchUserInfo, loginResponse, setAppMode } from "../user/UserActions";
import { getLoginPromptParams } from "../utils/utils";
import OptModal from "./OptModal";
import { FullPageLoading } from "./FullPageLoading";

function GlifeView() {
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [userInfo, setUserInfo] = useState<UserInfo>({});
  const dispatch = useDispatch();
  const history = useHistory();
  const [overrideAuthCode] = useGetQueryParamValues(["overrideAuthCode"])();

  const handleUserLogin = useCallback(
    (userInfo: UserInfo) => {
      const isLoginSuccess = userInfo.responseStatus === LoginResponseStatus.SUCCESS;
      const shouldPromptLogin = userInfo.responseStatus === LoginResponseStatus.THIRD_PARTY_SSO_USER_EXIST;
      const isDeferredSignUp = userInfo.responseStatus === LoginResponseStatus.THIRD_PARTY_SSO_DEFERRED_SIGNUP;

      if (isLoginSuccess) {
        dispatch(loginResponse(userInfo));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dispatch(fetchUserInfo(true) as any);
        history.replace("/glife-landingpage");
      }
      if (shouldPromptLogin) {
        history.replace(`/glife/login${getLoginPromptParams(userInfo.email, userInfo.phoneNumber, userInfo.verificationChannel)}`);
      }
      if (isDeferredSignUp) {
        history.replace("/glife-landingpage");
      }
    },
    [dispatch, history],
  );
  const successCallbackSendAuthCode = useCallback(
    (userInfo: UserInfo) => {
      if (!userInfo) {
        history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
        return;
      }

      setUserInfo(userInfo);

      if (userInfo.blocked) {
        history.replace(`/error-page/${ErrorPageTypes.USER_BLOCKED}`);
        return;
      }
      if (userInfo.attributes?.["glifeHasConsented"] === "false") {
        setShowOtpModal(true);
        return;
      }
      handleUserLogin(userInfo);
    },
    [handleUserLogin, history],
  );
  const errorCallbackSendAuthCode = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (error: Error | any) => {
      if (userDidNotConsentDataSharingError(error?.message)) {
        history.replace(`/error-page/${ErrorPageTypes.GLIFE_USER_DID_NOT_CONSENT_DATA_SHARING}`);
        return;
      }
      if (error?.response?.status === 406) {
        history.replace(`/error-page/${ErrorPageTypes.GLIFE_UNDER_AGE}`);
        return;
      }
      history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
    },
    [history],
  );
  useGlifeCommunication(successCallbackSendAuthCode, errorCallbackSendAuthCode, overrideAuthCode);

  useEffect(() => {
    dispatch(setAppContext(AppContext.GLIFE));
    dispatch(setAppMode(AppMode.EMBEDDED));
  }, [dispatch]);

  const hideModal = () => {
    setShowOtpModal(false);
  };

  return (
    <>
      <OptModal
        show={showOtpModal}
        hide={hideModal}
        handleUserLogin={() => handleUserLogin(userInfo)}
      />
      {!showOtpModal && <FullPageLoading />}
    </>
  );
}

export default GlifeView;
