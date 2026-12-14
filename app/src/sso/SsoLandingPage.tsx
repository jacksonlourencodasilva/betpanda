import { useEffect } from "react";
import { useRouteMatch, useLocation } from "react-router-dom";
import { LoginType, SSOLoginRequest } from "../http/protocol";

export const SsoLandingPage = () => {
  const match = useRouteMatch<{ loginType: LoginType }>();
  const location = useLocation();

  useEffect(() => {
    // Check if this is a popup window - check inside effect to ensure it's reactive
    const isPopup = window.opener && !window.opener.closed;

    if (isPopup && match.params.loginType) {
      // Check opener is still available
      if (!window.opener || window.opener.closed) {
        window.close();
        return;
      }

      // Collect data from URL
      const rawQuery = location.search;
      const request: SSOLoginRequest = {
        loginType: match.params.loginType,
      };

      try {
        // Send the prepared request data to the main window
        window.opener.postMessage(
          {
            type: "SSO_LOGIN_REQUEST",
            request,
            rawQuery,
            loginType: match.params.loginType,
          },
          window.location.origin,
        );
      } catch (e) {
        // Failed to send SSO message to main window
      }

      // Close the popup immediately
      window.close();
    }
  }, [match.params.loginType, location.search]);

  return <div className="sso-landing-page"></div>;
};

export default SsoLandingPage;
