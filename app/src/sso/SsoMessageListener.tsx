import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { getContainer } from "../ioc/IOCSetup";
import { LoginResponseStatus, SSOLoginRequest } from "../http/protocol";
import { loginWithSso } from "../user/UserActions";
import { useSsoContext } from "./SsoContext";
import { SsoLoginError, evaluateSsoResponseStatus } from "./ssoUtils";
import { useHistory, useLocation } from "react-router";
import { removeModalSearchParams } from "../onboardingpage/modalview/utils";
import { t } from "../i18n";

/**
 * Listens for SSO login messages from popup windows and dispatches the login action in the main window
 * The setProcessingSsoLogin function is used to set the processing state of the SSO login ( ensures navigation only on sso login, since the handler is located in root. won't conflict with regular authentication ).
 *
 * @returns null
 */
const SsoMessageListener = (): null => {
  const dispatch = useDispatch();
  const { setProcessingSsoLogin, setSsoResponseStatus } = useSsoContext();
  const location = useLocation();
  const history = useHistory();
  const isProcessingRef = useRef(false);

  // Refs so the effect can run once; handler always sees latest callbacks
  const dispatchRef = useRef(dispatch);
  const setProcessingSsoLoginRef = useRef(setProcessingSsoLogin);
  const setSsoResponseStatusRef = useRef(setSsoResponseStatus);
  const locationRef = useRef(location);
  const historyRef = useRef(history);

  dispatchRef.current = dispatch;
  setProcessingSsoLoginRef.current = setProcessingSsoLogin;
  setSsoResponseStatusRef.current = setSsoResponseStatus;
  locationRef.current = location;
  historyRef.current = history;

  // Single subscription; handler reads latest values from refs to avoid re-running effect on location/context changes.
  useEffect(() => {
    const abortController = new AbortController();
    const { signal } = abortController;

    const messageHandler = async (event: MessageEvent) => {
      // Bail out immediately: window "message" fires for extensions, iframes, devtools, etc.
      if (event.data?.type !== "SSO_LOGIN_REQUEST") {
        return;
      }

      // Verify origin for security
      // Note: We allow both expectedOrigin (from backend config) and window.location.origin
      // This handles cases where the app is served from a different origin than the backend API
      // In production, ensure both origins are trusted and properly configured
      const baseUrl = getContainer().getHttpService().getBaseUrl();
      const expectedOrigin = new URL(baseUrl).origin;

      if (event.origin !== expectedOrigin && event.origin !== window.location.origin) {
        // SSO message rejected: origin mismatch
        return;
      }

      // Validate message structure before destructuring
      if (!event.data.request || !event.data.request.loginType) {
        return;
      }

      if (isProcessingRef.current) {
        return;
      }

      const { request, rawQuery }: { request: SSOLoginRequest; rawQuery: string } = event.data;
      const dispatch = dispatchRef.current;
      const setProcessing = setProcessingSsoLoginRef.current;
      const setStatus = setSsoResponseStatusRef.current;
      const loc = locationRef.current;
      const hist = historyRef.current;

      try {
        isProcessingRef.current = true;
        setProcessing(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await dispatch(loginWithSso(request, rawQuery || "") as any);
        if (signal.aborted) return;
        setStatus(null);
      } catch (e: unknown) {
        if (signal.aborted) return;
        if (loc.search) {
          const cleanedSearchParams = removeModalSearchParams(new URLSearchParams(loc.search));
          hist.replace({
            pathname: loc.pathname,
            search: cleanedSearchParams,
          });
        }

        if (e instanceof SsoLoginError) {
          const isEligible = evaluateSsoResponseStatus(e.responseStatus);
          if (isEligible) {
            setStatus({
              status: e.responseStatus,
              message: e.errorMessage || e.message,
            });
          } else {
            setStatus({
              status: LoginResponseStatus.AUTHENTICATION_FAILED,
              message: e.errorMessage || e.message,
            });
          }
        } else {
          setStatus({
            status: LoginResponseStatus.AUTHENTICATION_FAILED,
            message: e instanceof Error ? e.message : t("forms.sso.unexpected-error"),
          });
        }
      } finally {
        isProcessingRef.current = false;
        if (!signal.aborted) {
          setProcessing(false);
        }
      }
    };

    window.addEventListener("message", messageHandler);
    return () => {
      abortController.abort();
      window.removeEventListener("message", messageHandler);
      isProcessingRef.current = false;
    };
  }, []);

  return null; // This component doesn't render anything
};

export default SsoMessageListener;
