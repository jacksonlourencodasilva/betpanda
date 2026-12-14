import { useEffect } from "react";
import { Helmet } from "react-helmet";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router";
import { useLocation } from "react-router-dom";
import { ErrorPageTypes } from "../errorpage/ErrorPage";
import { AppContext, AppMode, LoginResponseStatus } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { getUserUid, isUserInfoLoaded } from "../selectors/user-selectors";
import { setAppContext } from "../settings/SettingsActions";
import { fetchUserInfo, loginResponse, setAppMode } from "../user/UserActions";
import { useGlifeOneTimeToken } from "./useGlifeOneTimeToken";
import { FullPageLoading } from "./FullPageLoading";

function GlifeExternalLinkView() {
  const dispatch = useDispatch();
  const history = useHistory();
  const location = useLocation();
  const { authenticateWithOneTimeToken } = useGlifeOneTimeToken();
  const userInfoLoaded = useSelector(isUserInfoLoaded);
  const userUid = useSelector(getUserUid);
  const queryParams = new URLSearchParams(location.search);
  const link = queryParams.get("link");
  const token = queryParams.get("token");
  const glifeUserUid = queryParams.get("useruid");
  const userService = getContainer().getUserService();

  useEffect(() => {
    dispatch(setAppContext(AppContext.GLIFE));
    dispatch(setAppMode(AppMode.NONE));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const authenticate = async (token: string) => {
      try {
        return await authenticateWithOneTimeToken(token);
      } catch (err) {
        history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
      }
    };
    const doLinking = async () => {
      if (link == null) {
        return history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
      }

      const decodedLink = decodeURIComponent(link);

      if (userUid === glifeUserUid) {
        return history.replace(decodedLink);
      }
      if (token == null) {
        return history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
      }

      try {
        await userService.logout();
        const userInfo = await authenticate(token);
        const isLoginSuccess = userInfo.responseStatus === LoginResponseStatus.SUCCESS;

        if (isLoginSuccess) {
          dispatch(loginResponse(userInfo));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await dispatch(fetchUserInfo(true) as any);
        } else {
          throw new Error("Login failed");
        }

        history.replace(decodedLink);
      } catch (error) {
        history.replace(`/error-page/${ErrorPageTypes.GLIFE}`);
      }
    };

    // First we need to know if the user has a valid session before continuing
    if (!userInfoLoaded) return;

    doLinking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfoLoaded]);

  return (
    <>
      <Helmet>
        <title>Bet88</title>
      </Helmet>
      <FullPageLoading />
    </>
  );
}

export default GlifeExternalLinkView;
