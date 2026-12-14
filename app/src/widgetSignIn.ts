import { WidgetAuthentication } from "./http/protocol";

/** What a third-party widget script exposes on `window` under its variable name; every hook is optional. */
export interface WidgetApi {
  historyChange?: (path: string) => void;
  login?: (token?: string) => void;
  logout?: () => void;
  error?: () => void;
}

export const POKER_WIDGET_NAME_ID = "poker";

/** The API a widget script has put on `window` under its variable name, if it has loaded. */
export const widgetApiOf = (variableName: string): WidgetApi | undefined => (window as unknown as Record<string, WidgetApi | undefined>)[variableName];

/** Logs each widget that needs sign-in in with its token, or tells it its sign-in failed. */
export const signInWidgets = (authentications: WidgetAuthentication[]): void => {
  authentications.forEach((authentication) => {
    if (!authentication.variableName || !authentication.authenticationRequired) return;

    try {
      const widgetApi = widgetApiOf(authentication.variableName);
      if (!authentication.error) {
        widgetApi?.login?.(authentication.token);
      } else {
        widgetApi?.error?.();
      }
    } catch {
      // A third-party widget's failure must not stop the other widgets from signing in.
    }
  });
};
