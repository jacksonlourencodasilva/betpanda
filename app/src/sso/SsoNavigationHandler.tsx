import { useEffect } from "react";
import { useSelector } from "react-redux";
import { AppState } from "../RootReducer";
import { LoginStatus } from "../http/Types";
import { useSsoContext } from "./SsoContext";

/**
 * Handles navigation after SSO login
 * Monitors user status and navigates accordingly when SSO login is being processed
 * @returns null
 */
const SsoNavigationHandler = () => {
  const user = useSelector((app: AppState) => app.user);
  const userStatus = user && user.status;
  const { isProcessingSsoLogin, setProcessingSsoLogin } = useSsoContext();

  // Handle navigation after login status changes (only when processing SSO login)
  useEffect(() => {
    if (!isProcessingSsoLogin) {
      return;
    }

    // NS-1722: Refactor to use the new navigation system
    if (userStatus === LoginStatus.LOGGED_IN) {
      setProcessingSsoLogin(false);
    } else {
      // To ensure that the processing state is set to false when the user is not logged in or when the SSO login fails. OBS! only in development mode.
      setProcessingSsoLogin(false);
    }
  }, [userStatus, isProcessingSsoLogin, setProcessingSsoLogin]);

  return null;
};

export default SsoNavigationHandler;
