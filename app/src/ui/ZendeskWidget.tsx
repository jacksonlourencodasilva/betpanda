import { useCallback, useEffect, useRef, useState } from "react";
import { LoginStatus } from "../http/Types";
import { useAppSelector } from "../RootReducer";
import { usePrevious } from "../user/ui/utils";
import { fetchZendeskJwt } from "./ZendeskService";

const ZENDESK_SCRIPT_ID = "ze-snippet";
const ZENDESK_SNIPPET_URL = "https://static.zdassets.com/ekr/snippet.js";

export const ZendeskWidget = () => {
  const settings = useAppSelector((app) => app.settings?.settings);
  const user = useAppSelector((app) => app.user);

  const [scriptLoaded, setScriptLoaded] = useState<boolean>(false);
  const widgetEnabledRef = useRef<boolean | undefined>(settings?.zendeskEnabled);
  const warnedOnFetchFailureRef = useRef<boolean>(false);
  // Distinguishes initial-fetch failure (no existing session — safe to forcibly clear)
  // from refresh failure (existing session — must NOT clear; the widget continues in anonymous mode).
  const hasSucceededOnceRef = useRef<boolean>(false);

  const warnOnceOnJwtFailure = useCallback((error: unknown) => {
    if (warnedOnFetchFailureRef.current) {
      return;
    }
    warnedOnFetchFailureRef.current = true;
    console.warn("Zendesk JWT fetch failed; falling back to guest mode", error);
  }, []);

  // Guarded logout — the SDK can throw if it is not ready; a chat-widget teardown
  // must never surface as an error to the rest of the app.
  const clearSession = useCallback(() => {
    try {
      window.zE?.("messenger", "logoutUser");
    } catch (error) {
      console.debug("Zendesk logoutUser failed (SDK not ready?)", error);
    }
  }, []);

  // Register the loginUser handler. Zendesk re-invokes this callback whenever it needs a
  // token — on initial sign-in and again on 401/expiry — so it must mint a *fresh* JWT each
  // time rather than replaying a captured one. That re-invocation is the refresh mechanism;
  // Web Messenger exposes no token-expiry event to subscribe to.
  const handOffJwt = useCallback(() => {
    if (!window.zE) {
      return;
    }
    const provideJwt = async (deliverJwt: (jwt: string) => void) => {
      try {
        const jwt = await fetchZendeskJwt();
        deliverJwt(jwt);
        hasSucceededOnceRef.current = true;
      } catch (error) {
        warnOnceOnJwtFailure(error);
        // Only force-clear when no authenticated session was ever established. On a refresh
        // failure an existing session must persist (the widget continues in anonymous mode) —
        // let Zendesk drop the expired token itself.
        if (!hasSucceededOnceRef.current) {
          clearSession();
        }
      }
    };
    try {
      window.zE("messenger", "loginUser", provideJwt);
    } catch (error) {
      // The SDK rejected the call itself (not a JWT fetch) — contain it so a broken
      // Messenger integration cannot blank the app.
      console.warn("Zendesk loginUser call failed; chat unavailable", error);
    }
  }, [warnOnceOnJwtFailure, clearSession]);

  const loadScript = useCallback(() => {
    const widgetKey = settings?.zendeskWidgetKey;
    if (!widgetKey) {
      return;
    }
    if (scriptLoaded) {
      return;
    }
    if (document.getElementById(ZENDESK_SCRIPT_ID) || window.zE) {
      setScriptLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.async = true;
    script.type = "text/javascript";
    script.id = ZENDESK_SCRIPT_ID;
    script.src = `${ZENDESK_SNIPPET_URL}?key=${encodeURIComponent(widgetKey)}`;

    script.addEventListener("load", () => {
      setScriptLoaded(true);
    });
    script.addEventListener("error", () => {
      console.error("Failed to load Zendesk Messenger snippet");
      script.remove();
    });

    document.head.appendChild(script);
  }, [scriptLoaded, settings?.zendeskWidgetKey]);

  const cleanupWidget = useCallback(() => {
    // Zendesk Messenger SDK doesn't expose a destroy(); remove the snippet tag and log
    // the visitor out, then reset local state. Mirrors FreshChat's cleanupWidget pattern
    // as closely as the Zendesk API allows.
    try {
      const existing = document.getElementById(ZENDESK_SCRIPT_ID);
      if (existing) {
        existing.remove();
      }
      window.zE?.("messenger", "logoutUser");
    } catch (error) {
      console.warn("Zendesk widget cleanup was partial", error);
    }
    hasSucceededOnceRef.current = false;
    setScriptLoaded(false);
  }, []);

  // Load the snippet only when the operator has Zendesk enabled.
  useEffect(() => {
    if (settings?.zendeskEnabled && !scriptLoaded) {
      loadScript();
    }
  }, [settings?.zendeskEnabled, scriptLoaded, loadScript]);

  // Login state handling. Single effect covers:
  //   - First run after scriptLoaded becomes true with user already LOGGED_IN: script load races
  //     with auth bootstrap, so we hand off the JWT once.
  //   - login transition (prev !== LOGGED_IN, current === LOGGED_IN): hand off JWT.
  //   - logout transition (prev === LOGGED_IN, current !== LOGGED_IN): tell Zendesk to clear.
  const prevStatus = usePrevious(user.status);
  const handedOffOnScriptLoadRef = useRef<boolean>(false);
  useEffect(() => {
    if (!scriptLoaded) {
      handedOffOnScriptLoadRef.current = false;
      return;
    }
    if (!handedOffOnScriptLoadRef.current) {
      handedOffOnScriptLoadRef.current = true;
      if (user.status === LoginStatus.LOGGED_IN) {
        handOffJwt();
      }
      return;
    }
    const isLoginTransition = prevStatus !== LoginStatus.LOGGED_IN && user.status === LoginStatus.LOGGED_IN;
    const isLogoutTransition = prevStatus === LoginStatus.LOGGED_IN && user.status !== LoginStatus.LOGGED_IN;
    if (isLoginTransition) {
      handOffJwt();
    } else if (isLogoutTransition) {
      clearSession();
      warnedOnFetchFailureRef.current = false;
      hasSucceededOnceRef.current = false;
    }
  }, [user.status, prevStatus, scriptLoaded, handOffJwt, clearSession]);

  // Operator-disable cleanup: when zendeskEnabled flips from true → false, tear down the snippet.
  useEffect(() => {
    const previouslyEnabled = widgetEnabledRef.current;
    const currentlyEnabled = settings?.zendeskEnabled;
    widgetEnabledRef.current = currentlyEnabled;

    if (previouslyEnabled === true && currentlyEnabled === false && scriptLoaded) {
      cleanupWidget();
    }
  }, [settings?.zendeskEnabled, scriptLoaded, cleanupWidget]);

  // Unmount cleanup: separate effect, empty deps so the cleanup fires only at unmount.
  // Uses refs (not state) so the cleanup callback closes over the latest values without
  // re-binding the effect on every render.
  const scriptLoadedRef = useRef<boolean>(scriptLoaded);
  useEffect(() => {
    scriptLoadedRef.current = scriptLoaded;
  }, [scriptLoaded]);
  useEffect(() => {
    return () => {
      if (scriptLoadedRef.current) {
        cleanupWidget();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

export default ZendeskWidget;
