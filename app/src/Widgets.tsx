import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { addScript } from "./bootstrap-utils";
import { WIDGET_SLOT_MOUNTED_EVENT } from "./core/ui/organisms/Widget/widgetSlotIds";
import { LoginStatus } from "./http/Types";
import { getContainer } from "./ioc/IOCSetup";
import { useAppSelector } from "./RootReducer";
import { usePokerWidgetSignIn } from "./usePokerWidgetSignIn";
import { usePrevious } from "./user/ui/utils";
import { signInWidgets, widgetApiOf } from "./widgetSignIn";

enum WidgetLoadStatus {
  INITIAL,
  LOADING_WIDGETS,
  SHOULD_DO_WIDGET_LOGIN,
  FINISHED,
}

const Widgets = () => {
  const settings = useAppSelector((app) => app.settings.settings);
  const status = useAppSelector((app) => app.user.status);
  const loginInFlight = useRef(false);
  // Bumped on every logout, so a sign-in answered after the session it was made for has ended is not used.
  const sessionGeneration = useRef(0);
  const prevStatus = usePrevious(status);
  const location = useLocation();
  const widgets = useMemo(() => settings?.widgets ?? [], [settings]);
  const [widgetLoadStatus, setWidgetLoadStatus] = useState(WidgetLoadStatus.INITIAL);
  const statusRef = useRef(status);
  const [slotMountCount, setSlotMountCount] = useState(0);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    const loadScripts = async () => {
      if (widgets?.length < 1) return;

      setWidgetLoadStatus(WidgetLoadStatus.LOADING_WIDGETS);
      await Promise.all(
        widgets.map(({ scriptUrl }) => {
          if (scriptUrl) {
            return addScript(scriptUrl);
          }
          return Promise.resolve();
        }),
      );

      // statusRef must be used here, as we need the current status that is set when the widgets has been loaded and not the status that was set when the this effect was created
      if (statusRef.current === LoginStatus.LOGGED_IN) {
        setWidgetLoadStatus(WidgetLoadStatus.SHOULD_DO_WIDGET_LOGIN);
      } else {
        setWidgetLoadStatus(WidgetLoadStatus.FINISHED);
      }
    };

    loadScripts();
  }, [widgets]);

  useEffect(() => {
    const onSlotMounted = (): void => setSlotMountCount((count) => count + 1);
    window.addEventListener(WIDGET_SLOT_MOUNTED_EVENT, onSlotMounted);
    return () => window.removeEventListener(WIDGET_SLOT_MOUNTED_EVENT, onSlotMounted);
  }, []);

  // Re-runs on slot mounts too: a widget that looked for its slot at the last route change may
  // have found nothing yet.
  useEffect(() => {
    if (widgetLoadStatus !== WidgetLoadStatus.FINISHED || widgets.length < 1) return;
    widgets.forEach((widget) => {
      if (widget.variableName) {
        try {
          widgetApiOf(widget.variableName)?.historyChange?.(location.pathname);
        } catch {
          // A third-party widget's failure must not break route handling for the host or other widgets.
        }
      }
    });
  }, [location.pathname, widgets, widgetLoadStatus, slotMountCount]);

  useEffect(() => {
    if (widgetLoadStatus === WidgetLoadStatus.INITIAL || widgetLoadStatus === WidgetLoadStatus.LOADING_WIDGETS || widgets.length < 1) return;

    const doLogin = async (): Promise<void> => {
      const generation = sessionGeneration.current;
      loginInFlight.current = true;
      try {
        const authentications = await getContainer().getUserService().widgetsAuthenticate();
        // Tokens for a session that has since logged out were meant for someone who has been signed out already.
        if (generation === sessionGeneration.current && statusRef.current === LoginStatus.LOGGED_IN) signInWidgets(authentications);
      } catch (error) {
        console.error("Widget sign-in failed:", error);
      }
      loginInFlight.current = false;

      // The player logged out and in again while the request was on its way, so the new session needs its own sign-in.
      if (generation !== sessionGeneration.current && statusRef.current === LoginStatus.LOGGED_IN) {
        doLogin();
        return;
      }
      // Widgets keep getting route changes and logout even when the sign-in request failed.
      setWidgetLoadStatus(WidgetLoadStatus.FINISHED);
    };

    const userRecentlyLoggedIn = status === LoginStatus.LOGGED_IN && prevStatus !== LoginStatus.LOGGED_IN;
    const userRecentlyLoggedOut = status === LoginStatus.LOGGED_OUT && prevStatus !== LoginStatus.LOGGED_OUT;

    // Before the sign-in branch, so a logout that lands while the sign-in request is in flight still reaches the widgets.
    if (userRecentlyLoggedOut) {
      sessionGeneration.current += 1;
      widgets.forEach((widget) => {
        if (!widget.variableName) return;
        try {
          widgetApiOf(widget.variableName)?.logout?.();
        } catch {
          // A third-party widget's failure must not stop the other widgets from signing out.
        }
      });
    }

    if (widgetLoadStatus === WidgetLoadStatus.SHOULD_DO_WIDGET_LOGIN) {
      if (loginInFlight.current) return;
      if (status === LoginStatus.LOGGED_IN) {
        doLogin();
      } else {
        setWidgetLoadStatus(WidgetLoadStatus.FINISHED);
      }
      return;
    }

    if (userRecentlyLoggedIn) {
      setWidgetLoadStatus(WidgetLoadStatus.SHOULD_DO_WIDGET_LOGIN);
    }
  }, [status, widgets, prevStatus, widgetLoadStatus]);

  usePokerWidgetSignIn(widgets, widgetLoadStatus !== WidgetLoadStatus.INITIAL && widgetLoadStatus !== WidgetLoadStatus.LOADING_WIDGETS);

  return <></>;
};

export default Widgets;
