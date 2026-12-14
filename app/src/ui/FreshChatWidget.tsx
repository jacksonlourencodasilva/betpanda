import React, { useEffect, useState, useRef, useCallback } from "react";
import { FreshchatConfig, HeaderProperty } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { useAppSelector } from "../RootReducer";
import { usePrevious } from "../user/ui/utils";
export const CHAT_OPENED = "chat-opened";
export const CHAT_CLOSED = "chat-closed";

// Loading the widget is deferred so it stays off the critical path. The first interaction is the primary trigger;
// the delay constants tune the idle fallback for visitors who never interact.
const IDLE_LOAD_DELAY_MS = 5000;
const IDLE_CALLBACK_TIMEOUT_MS = 2000;
const INTERACTION_LOAD_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

interface PendingOpen {
  promise: Promise<boolean>;
  settle: (opened: boolean) => void;
}

let pendingOpen: PendingOpen | undefined;
// Set once the script has loaded without a widget token; the token only comes from settings, so no later open can succeed.
let widgetUnconfigured = false;
const loadRequestSubscribers = new Set<() => void>();

interface WidgetEventHandlers {
  opened?: () => void;
  closed?: () => void;
  loaded?: () => void;
}

// hideChatButton and eagerLoad are Freshchat SDK init options that the backend-generated config type does not model.
interface FreshchatInitConfig extends FreshchatConfig {
  headerProperty: HeaderProperty & { hideChatButton: boolean };
  eagerLoad: boolean;
}

function detachWidgetHandlers(handlers: WidgetEventHandlers): void {
  if (!window.fcWidget?.off) {
    return;
  }
  const subscriptions: [string, (() => void) | undefined][] = [
    ["widget:opened", handlers.opened],
    ["widget:closed", handlers.closed],
    ["widget:loaded", handlers.loaded],
  ];
  subscriptions.forEach(([eventName, handler]) => {
    if (handler) {
      window.fcWidget.off(eventName, handler);
    }
  });
}

export const FreshChatWrapper = () => {
  const settings = useAppSelector((app) => app.settings);
  //wait to mount until settings are fetched;
  if (!settings.settings) {
    return <div />;
  }

  return <FreshChatWidget />;
};
/**
 * Asks the mounted widget to inject the Freshchat script now instead of waiting for the first interaction
 * or the idle fallback. A no-op while no widget is mounted or once the script is already loading.
 */
export function requestFreshChatLoad(): void {
  loadRequestSubscribers.forEach((subscriber) => subscriber());
}
function showAndOpenWidget(): void {
  window.fcWidget.show();
  window.fcWidget.open();
}
function settlePendingOpen(opened: boolean): void {
  const settled = pendingOpen;
  pendingOpen = undefined;
  settled?.settle(opened);
}
/**
 * Opens the chat from any support entry point. Before the script has loaded this starts the load and opens
 * the chat once Freshchat reports it is ready, so an early click is never lost.
 *
 * Resolves to `false` instead of rejecting when the chat cannot be opened, so callers that ignore the result
 * never surface an unhandled rejection: when the script fails to load, immediately on every call once the
 * script has loaded without a widget token, and when the widget unmounts while the open is pending.
 * While no widget is mounted at all (Freshchat disabled), the request stays pending and is honoured if one mounts.
 * Calls made while an open is already pending share its promise.
 */
export function openFreshChat(): Promise<boolean> {
  if (window.fcWidget?.isLoaded?.()) {
    showAndOpenWidget();
    return Promise.resolve(true);
  }
  if (widgetUnconfigured) {
    return Promise.resolve(false);
  }
  if (!pendingOpen) {
    let settle: (opened: boolean) => void = () => undefined;
    const promise = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    pendingOpen = { promise, settle };
  }
  const { promise } = pendingOpen;
  requestFreshChatLoad();
  return promise;
}
function handleWidgetLoaded(): void {
  if (pendingOpen) {
    showAndOpenWidget();
    settlePendingOpen(true);
  }
}
function scheduleIdleLoad(load: () => void): () => void {
  let timeoutId: number | undefined;
  let idleCallbackId: number | undefined;
  const startDelay = (): void => {
    timeoutId = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idleCallbackId = window.requestIdleCallback(load, { timeout: IDLE_CALLBACK_TIMEOUT_MS });
      } else {
        load();
      }
    }, IDLE_LOAD_DELAY_MS);
  };
  if (document.readyState === "complete") {
    startDelay();
  } else {
    window.addEventListener("load", startDelay, { once: true });
  }
  return () => {
    window.removeEventListener("load", startDelay);
    window.clearTimeout(timeoutId);
    if (idleCallbackId !== undefined && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleCallbackId);
    }
  };
}
export function hideFreshChat() {
  if (window.fcWidget?.isLoaded?.()) {
    window.fcWidget.hide();
  }
}
export const FreshChatWidget = () => {
  const settings = useAppSelector((app) => app.settings?.settings);

  const user = useAppSelector((app) => app.user);
  const [scriptLoaded, setScriptLoaded] = useState<boolean>(false);
  const [loadRequestCount, setLoadRequestCount] = useState<number>(() => (pendingOpen ? 1 : 0));
  const scriptLoadingRef = useRef<boolean>(false);
  const eventHandlersRef = useRef<WidgetEventHandlers>({});
  const widgetInitializedRef = useRef<boolean>(false);
  const prevFreshChatEnabledRef = useRef<boolean | undefined>(settings?.freshChatEnabled);
  const timeoutRefsRef = useRef<number[]>([]);

  const setUserProperties = useCallback(() => {
    try {
      if (window.fcWidget && window.fcWidget.isLoaded && window.fcWidget.isLoaded()) {
        const properties = {
          email: user.user?.email,
          keyword: `User Level ${user.user?.currentLevel}`,
          cf_player_id: user.user?.userUid,
          cf_user_level: `User Level ${user.user?.currentLevel}`,
        };
        window.fcWidget.user.setProperties(properties);
        return true;
      }
    } catch (error) {
      console.error("Failed to set Freshchat user properties:", error);
    }
    return false;
  }, [user.user?.email, user.user?.currentLevel, user.user?.userUid]);

  const cleanupTimeouts = useCallback(() => {
    timeoutRefsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
    timeoutRefsRef.current = [];
  }, []);

  const attemptSetProperties = useCallback(
    (retries = 3) => {
      if (retries === 3) cleanupTimeouts();
      if (setUserProperties() || retries === 0) return;
      const id = window.setTimeout(() => attemptSetProperties(retries - 1), 500);
      timeoutRefsRef.current.push(id);
    },
    [setUserProperties, cleanupTimeouts],
  );

  const cleanupWidget = useCallback(() => {
    if (window.fcWidget) {
      detachWidgetHandlers(eventHandlersRef.current);
      if (window.fcWidget.destroy) {
        window.fcWidget.destroy();
      }
    }
    widgetInitializedRef.current = false;
    eventHandlersRef.current = {};
  }, []);

  const loadScript = useCallback(() => {
    const id = "freshchat-lib";
    if (!scriptLoaded && (document.getElementById(id) || window.fcWidget)) {
      setScriptLoaded(true);
      return;
    }
    if (scriptLoaded) return;

    const script = document.createElement("script");
    script.async = true;
    script.type = "text/javascript";
    script.src = "https://wchat.freshchat.com/js/widget.js";
    script.id = id;

    script.addEventListener("load", () => {
      scriptLoadingRef.current = false;
      setScriptLoaded(true);
    });

    script.addEventListener("error", () => {
      console.error("Failed to load Freshchat widget script");
      scriptLoadingRef.current = false;
      script.remove();
      settlePendingOpen(false);
    });

    scriptLoadingRef.current = true;
    document.head.appendChild(script);
  }, [scriptLoaded]);

  const initWidget = useCallback(() => {
    const token = settings?.freshChatWidgetToken;
    const siteId = settings?.freshChatWidgetSiteId;
    let host = "https://wchat.freshchat.com";

    if (settings?.freshChatHost && settings.freshChatHost.trim().length > 0) {
      host = settings.freshChatHost;
    }

    if (!token) {
      widgetUnconfigured = true;
      settlePendingOpen(false);
      return;
    }
    if (widgetInitializedRef.current) {
      return;
    }

    detachWidgetHandlers(eventHandlersRef.current);

    const config: FreshchatInitConfig = {
      ...(settings?.freshChatConfig || {}),
      headerProperty: { ...(settings?.freshChatConfig?.headerProperty || {}), hideChatButton: true },
      eagerLoad: false,
    };

    window.fcWidget.init({
      token: token,
      host: host,
      siteId: siteId,
      config: config,
    });

    eventHandlersRef.current.opened = () => {
      window.postMessage(CHAT_OPENED, window.location.origin);
    };
    eventHandlersRef.current.closed = () => {
      window.postMessage(CHAT_CLOSED, window.location.origin);
    };
    eventHandlersRef.current.loaded = handleWidgetLoaded;

    window.fcWidget.on("widget:opened", eventHandlersRef.current.opened);
    window.fcWidget.on("widget:closed", eventHandlersRef.current.closed);
    window.fcWidget.on("widget:loaded", eventHandlersRef.current.loaded);

    widgetInitializedRef.current = true;
    widgetUnconfigured = false;

    if (user.status === LoginStatus.LOGGED_IN) {
      setUserProperties();
    }
  }, [settings?.freshChatWidgetToken, settings?.freshChatWidgetSiteId, settings?.freshChatHost, settings?.freshChatConfig, user.status, setUserProperties]);
  // Race condition fix: Set properties on login with retry mechanism
  const prevStatus = usePrevious(user.status);
  useEffect(() => {
    // Only trigger on transition from not-logged-in to logged-in
    if (prevStatus !== undefined && prevStatus !== LoginStatus.LOGGED_IN && user.status === LoginStatus.LOGGED_IN) {
      attemptSetProperties();
    }

    // Cleanup timeouts on unmount or when user status changes
    return cleanupTimeouts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.status, attemptSetProperties, cleanupTimeouts]);

  // Update user properties when level changes while logged in
  useEffect(() => {
    if (user.status === LoginStatus.LOGGED_IN && widgetInitializedRef.current) {
      attemptSetProperties();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.user?.currentLevel]);

  const prevScriptLoadedRef = useRef<boolean>(false);

  const requestLoad = useCallback((): void => setLoadRequestCount((count) => count + 1), []);

  // Explicit requests stay subscribed until the script has loaded, so a request after a failed load retries it.
  useEffect(() => {
    if (!settings?.freshChatEnabled || scriptLoaded) {
      return;
    }
    loadRequestSubscribers.add(requestLoad);
    return () => {
      loadRequestSubscribers.delete(requestLoad);
    };
  }, [settings?.freshChatEnabled, scriptLoaded, requestLoad]);

  useEffect(() => {
    if (!settings?.freshChatEnabled || scriptLoaded || loadRequestCount > 0) {
      return;
    }
    INTERACTION_LOAD_EVENTS.forEach((eventName) => window.addEventListener(eventName, requestLoad, { passive: true, once: true }));
    const cancelIdleLoad = scheduleIdleLoad(requestLoad);
    return () => {
      INTERACTION_LOAD_EVENTS.forEach((eventName) => window.removeEventListener(eventName, requestLoad));
      cancelIdleLoad();
    };
  }, [settings?.freshChatEnabled, scriptLoaded, loadRequestCount, requestLoad]);

  useEffect(() => {
    if (settings?.freshChatEnabled && loadRequestCount > 0 && scriptLoaded === false && !scriptLoadingRef.current) {
      loadScript();
    }
  }, [settings?.freshChatEnabled, loadRequestCount, scriptLoaded, loadScript]);

  // Init widget and set user properties when script loads
  useEffect(() => {
    const prev = prevScriptLoadedRef.current;
    prevScriptLoadedRef.current = scriptLoaded;

    if (prev === false && scriptLoaded === true) {
      initWidget();
      if (user.status === LoginStatus.LOGGED_IN) {
        attemptSetProperties();
      }
    }

    return cleanupTimeouts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptLoaded]);

  // Initialize widget when user becomes available (if script already loaded)
  useEffect(() => {
    if (scriptLoaded && user?.user && !widgetInitializedRef.current) {
      initWidget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptLoaded, user?.user?.userUid, user?.status]);

  // Cleanup: Destroy widget on unmount or when disabled
  useEffect(() => {
    const prevEnabled = prevFreshChatEnabledRef.current;
    const currentEnabled = settings?.freshChatEnabled;
    prevFreshChatEnabledRef.current = currentEnabled;

    // Only cleanup when changing from enabled to disabled
    if (prevEnabled === true && currentEnabled === false && widgetInitializedRef.current) {
      cleanupWidget();
    }

    return () => {
      // Runs on unmount and whenever freshChatEnabled changes, both of which invalidate the current load: fail any waiting open and clear the no-token flag so new settings can retry.
      settlePendingOpen(false);
      widgetUnconfigured = false;
      if (widgetInitializedRef.current) {
        cleanupWidget();
      }
    };
  }, [settings?.freshChatEnabled, cleanupWidget]);

  return null;
};

export default FreshChatWrapper;
