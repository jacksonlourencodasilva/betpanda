import { Settings } from "../http/protocol";

// A Map, not an object literal: the key is a URL segment, and "__proto__" or "valueOf" must not resolve to a prototype member.
const TYPED_SECTIONS = new Map<string, (settings: Settings) => boolean | undefined>([
  ["casino", (settings) => settings.casinoEnabled],
  ["poker", (settings) => settings.pokerEnabled],
  ["sportsbook", (settings) => settings.sportsbookEnabled],
  ["racing", (settings) => settings.racingEnabled],
]);

/**
 * Decides which route a home-screen (PWA) relaunch should reopen after the player visits `pathname`.
 * @param pathname - Router path without the locale prefix
 * @param settings - Operator settings; undefined until they have loaded
 * @returns The route to remember, or undefined to keep the previously remembered route
 */
export function resolveRouteToRemember(pathname: string, settings?: Settings): string | undefined {
  if (!settings) {
    return undefined;
  }
  const segments = pathname.split("/").filter((segment) => segment.length > 0);
  const [section, subRoute] = segments;
  // Rebuilt from segments so a "//"-prefixed pathname can never be stored as a protocol-relative URL.
  const canonicalPath = `/${segments.join("/")}`;

  const getSectionEnabled = section ? TYPED_SECTIONS.get(section) : undefined;
  if (getSectionEnabled) {
    // Exit routes are provider return-URL handlers; the route they redirect to records itself.
    if (!getSectionEnabled(settings) || subRoute === "exit") {
      return undefined;
    }
    if (section === "casino") {
      return subRoute === "play" ? "/casino" : canonicalPath;
    }
    return `/${section}`;
  }
  if (section === "originals") {
    return settings.originalsEnabled ? "/originals" : undefined;
  }
  // The promo page route is /promo/:id; deeper paths are not pages.
  if (section === "promo" && segments.length === 2) {
    return canonicalPath;
  }
  return undefined;
}
