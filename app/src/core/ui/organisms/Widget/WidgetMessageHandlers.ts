import { navigateHandler } from "./handlers/navigateHandler";
import { openPublicProfileHandler } from "./handlers/openPublicProfileHandler";
import type { MessageHandler } from "./widgetMessages";
import { WidgetMessages } from "./widgetMessages";

/**
 * Maps every WidgetMessages value to its handler function.
 * Using Record<WidgetMessages, MessageHandler> means TypeScript will error
 * if a new enum value is added without a corresponding handler entry.
 */
export const WIDGET_MESSAGE_HANDLERS: Record<WidgetMessages, MessageHandler> = {
  [WidgetMessages.OPEN_PUBLIC_PROFILE]: openPublicProfileHandler,
  [WidgetMessages.NAVIGATE]: navigateHandler,
};
