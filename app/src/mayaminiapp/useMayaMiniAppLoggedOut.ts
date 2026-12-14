import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "react-router";
import { ErrorPageTypes } from "../errorpage/ErrorPage";
import { LoginStatus } from "../http/Types";
import { AppState } from "../RootReducer";
import { getIsMayaMiniAppContext } from "../selectors/settings-selectors";

// A user that is in the Maya mini app context should never be able to interact with app in a logged out state, thus showing an error page if such thing happens.
const useMayaMiniAppLoggedOut = () => {
  const loginStatus = useSelector((state: AppState) => state.user.status);
  const isMayaMiniApp = useSelector(getIsMayaMiniAppContext);
  const history = useHistory();

  useEffect(() => {
    const isLoggedOut = loginStatus === LoginStatus.LOGGED_OUT;

    if (isMayaMiniApp && isLoggedOut) {
      history.replace(`/error-page/${ErrorPageTypes.MAYAMINIAPP_LOGGED_OUT}`);
    }
  }, [isMayaMiniApp, history, loginStatus]);

  return null;
};

export default useMayaMiniAppLoggedOut;
