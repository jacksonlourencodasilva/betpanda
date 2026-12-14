import { useEffect, useRef } from "react";
import { useHistory } from "react-router";
import { useAppDispatch, useAppSelector } from "../../../../RootReducer";
import { WIDGET_MESSAGE_HANDLERS } from "./WidgetMessageHandlers";
import type { MessageHandler } from "./widgetMessages";

/**
 * Listens for widget postMessage events and dispatches them to the appropriate handler.
 *
 * Messages are validated against trusted origins (same-origin and configured widget script URLs)
 * before dispatching. Each supported message type is handled by a dedicated function in
 * WidgetMessageHandlers.ts. To add a new message type, add an enum value to WidgetMessages and
 * a corresponding entry in WIDGET_MESSAGE_HANDLERS.
 */
function WidgetMessageListener(): null {
  const history = useHistory();
  const dispatch = useAppDispatch();
  const widgets = useAppSelector((state) => state.settings.settings?.widgets);

  const historyRef = useRef(history);
  const widgetsRef = useRef(widgets);
  historyRef.current = history;
  widgetsRef.current = widgets;

  useEffect(() => {
    const handler = (event: MessageEvent): void => {
      const messageHandler = (WIDGET_MESSAGE_HANDLERS as Record<string, MessageHandler | undefined>)[event.data?.type];
      if (!messageHandler) return;

      const trustedOrigins = new Set<string>([
        window.location.origin,
        ...(widgetsRef.current ?? [])
          .filter((widget): widget is typeof widget & { scriptUrl: string } => !!widget.scriptUrl?.trim())
          .map((widget) => {
            try {
              return new URL(widget.scriptUrl).origin;
            } catch {
              return null;
            }
          })
          .filter((origin): origin is string => origin !== null),
      ]);
      if (!trustedOrigins.has(event.origin)) return;

      messageHandler(event.data, historyRef.current, dispatch);
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [dispatch]);

  return null;
}

export default WidgetMessageListener;
