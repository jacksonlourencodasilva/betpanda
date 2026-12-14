import { toSEOFriendlyString } from "../../user/ui/utils";
import { prettyUrl } from "../../utils/UrlUtils";

/**
 * Slug segments the game route accepts on top of the name-derived candidates.
 * The reward-claim flow links to `/casino/play/{gameId}/freespins`, putting a
 * marker where a slug belongs, so rejecting it would break claiming a reward.
 * Game route only — page, tab and category routes have no such marker.
 * Lowercase, so acceptance can compare against them without normalising.
 */
export const GAME_SLUG_EXCEPTIONS: readonly string[] = ["freespins"];

/**
 * Segments the lobby route carries in its `:tabId` slot that name no tab.
 * `/casino/search` is a route the app declares in its own right (App.tsx's
 * MENU_LAYOUT_ROUTES, NavMenu's header suppression), but it also matches the
 * lobby's `/casino/:tabId?/:name?` pattern, so "search" arrives where an id
 * belongs and would be read as an id that resolves to nothing.
 * Lowercase, so acceptance can compare against them without normalising.
 */
export const LOBBY_ROUTE_MARKERS: readonly string[] = ["search"];

/**
 * Every slug a link builder could currently produce for the given names.
 *
 * Two slug formulas are live at the same time and disagree — `prettyUrl` turns
 * "Hold & Win" into "hold-and-win" while `toSEOFriendlyString` yields
 * "hold-&-win" — and both forms are indexed, so both have to be accepted.
 *
 * @param names - Every name the resource is known by, including translations
 * @returns The de-duplicated, lowercased set of acceptable slugs
 */
export function casinoSlugCandidates(names: (string | undefined)[]): string[] {
  const candidates = names
    // prettyUrl is not optional-safe and throws on a missing name.
    .filter((name): name is string => !!name)
    .flatMap((name) => [prettyUrl(name), toSEOFriendlyString(name)])
    .map((candidate) => candidate.toLowerCase())
    .filter((candidate) => candidate.length > 0);

  return Array.from(new Set(candidates));
}

/**
 * Whether a URL slug segment is acceptable for a resource carrying these names.
 *
 * Deliberately lenient: a missing segment, and a resource no candidate can be
 * derived for, are both accepted. A false 404 on an indexed URL costs more than
 * letting an unnameable resource through.
 *
 * @param segment - The slug segment as it arrives from the router
 * @param names - Every name the resource is known by, including translations
 * @param exceptions - Non-slug markers the route accepts, e.g. GAME_SLUG_EXCEPTIONS
 */
export function isAcceptedCasinoSlug(segment: string | undefined, names: (string | undefined)[], exceptions: readonly string[] = []): boolean {
  if (!segment) {
    return true;
  }

  const candidates = casinoSlugCandidates(names);
  if (candidates.length === 0) {
    return true;
  }

  const slug = decodeSegment(segment).toLowerCase();

  return candidates.includes(slug) || exceptions.includes(slug);
}

/**
 * Whether a slug segment is acceptable on the game route.
 *
 * Exists so the game route cannot be wired without its exceptions: omitting them
 * fails closed and would 404 the reward-claim links, which no type or test in
 * this module would catch.
 *
 * @param segment - The slug segment as it arrives from the router
 * @param names - Every name the game is known by, including translations
 */
export function isAcceptedGameSlug(segment: string | undefined, names: (string | undefined)[]): boolean {
  return isAcceptedCasinoSlug(segment, names, GAME_SLUG_EXCEPTIONS);
}

/**
 * Slugs keep characters that a URL cannot carry raw — "&" and accented letters
 * both reach us percent-encoded when the link comes from outside the app. A
 * segment that is not valid encoding is compared as-is rather than discarded.
 */
function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
