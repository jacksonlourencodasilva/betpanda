import { closeSideMenuOverlay } from "../../../../../navigation/NavigationActions";
import type { MessageHandler } from "../widgetMessages";

/**
 * Navigates the host app to an internal path requested by a widget.
 * Pushes through the existing react-router history so navigation stays inside the SPA
 * (no full page reload). Surrounding whitespace is trimmed; the path is otherwise pushed
 * unchanged, including any query string and hash.
 *
 * Only internal paths are accepted: a string starting with a single "/". Anything else is
 * rejected silently — absolute URLs ("https://…"), protocol-relative paths ("//host"),
 * other schemes ("javascript:…"), empty/whitespace-only strings, and non-string values.
 *
 * Widgets can sit inside the side menu, which on mobile is a full-screen overlay that
 * would otherwise keep covering the destination page — so a successful navigation also
 * closes the side-menu overlay, mirroring how the menu's own links behave on click.
 */
export const navigateHandler: MessageHandler = (data, history, dispatch) => {
  const { path } = data;
  if (typeof path !== "string") return;
  const trimmedPath = path.trim();
  // Protocol-relative "//host" starts with "/" but resolves externally, so reject it too.
  if (!trimmedPath.startsWith("/") || trimmedPath.startsWith("//")) return;
  history.push(trimmedPath);
  dispatch(closeSideMenuOverlay());
};
