import type { History } from "history";
import type { AppDispatch } from "../../../../RootReducer";

/**
 * Messages that embedded widgets can send to the host application via postMessage.
 *
 * Widget usage:
 *   window.parent.postMessage({ type: WidgetMessages.OPEN_PUBLIC_PROFILE, userUid: "..." }, origin);
 *   window.parent.postMessage({ type: WidgetMessages.NAVIGATE, path: "/races" }, origin);
 */
export enum WidgetMessages {
  OPEN_PUBLIC_PROFILE = "OPEN_PUBLIC_PROFILE",
  NAVIGATE = "NAVIGATE",
}

/**
 * Signature every widget message handler must conform to.
 * Receives the raw postMessage payload, the app history instance, and the app
 * dispatch for handlers that need to update Redux state as part of handling.
 */
export type MessageHandler = (data: Record<string, unknown>, history: History, dispatch: AppDispatch) => void;
