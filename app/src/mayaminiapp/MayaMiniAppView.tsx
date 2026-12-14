import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router-dom";
import { ErrorPageTypes } from "../errorpage/ErrorPage";
import { AppContext, AppMode, LoginResponseStatus, UserInfo } from "../http/protocol";
import { DefaultPageLoader } from "../DefaultPageLoader";
import { getContainer } from "../ioc/IOCSetup";
import { getLoggedIn } from "../selectors/user-selectors";
import { setAppContext } from "../settings/SettingsActions";
import { fetchUserInfo, loginResponse, setAppMode } from "../user/UserActions";
import { getLoginPromptParams } from "../utils/utils";

function MayaMiniAppView() {
  const dispatch = useDispatch();
  const location = useLocation();
  const history = useHistory();
  const isLoggedIn = useSelector(getLoggedIn);
  const loginRedirectUrl = getContainer().getSettingsService().settingsData?.loginRedirectUrl;
  const mayaSessionId = new URLSearchParams(location.search).get("sessionId");
  const userService = getContainer().getUserService();

  useEffect(() => {
    dispatch(setAppContext(AppContext.MAYAMINIAPP));
    dispatch(setAppMode(AppMode.EMBEDDED));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const validateAndLoginUser = async () => {
      if (isLoggedIn) {
        await userService.logout();
      }
      if (!mayaSessionId) {
        history.replace(`/error-page/${ErrorPageTypes.MAYAMINIAPP}`);
        return;
      }

      try {
        const userInfo: UserInfo = (await userService.validateMayaSessionId(mayaSessionId)) as UserInfo;
        const isLoginSuccess = userInfo.responseStatus === LoginResponseStatus.SUCCESS;
        const shouldPromptLogin = userInfo.responseStatus === LoginResponseStatus.THIRD_PARTY_SSO_USER_EXIST;

        if (userInfo.blocked) {
          history.replace(`/error-page/${ErrorPageTypes.USER_BLOCKED}`);
          return;
        }
        if (isLoginSuccess) {
          dispatch(loginResponse(userInfo));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(fetchUserInfo(true) as any);
          history.replace(loginRedirectUrl ?? "/");
        }
        if (shouldPromptLogin) {
          history.replace(`/mayaminiapp/login${getLoginPromptParams(userInfo.email, userInfo.phoneNumber, userInfo.verificationChannel)}`);
        }
      } catch {
        history.replace(`/error-page/${ErrorPageTypes.MAYAMINIAPP}`);
        return;
      }
    };

    validateAndLoginUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <DefaultPageLoader />;
}

export default MayaMiniAppView;
