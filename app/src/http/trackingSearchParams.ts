import { searchParams } from "./Types";

const TRACKING_PARAMETER_NAMES: ReadonlySet<string> = new Set(Object.values(searchParams));

function decodeParameterName(rawName: string): string | null {
  try {
    return decodeURIComponent(rawName.replace(/\+/g, " "));
  } catch {
    return null;
  }
}

function isTrackingSegment(segment: string, extraNames: ReadonlySet<string>): boolean {
  const name = decodeParameterName(segment.split("=")[0]);
  return name !== null && (TRACKING_PARAMETER_NAMES.has(name) || extraNames.has(name));
}

/**
 * Removes our own tracking parameters from a landing query string once they have
 * been saved as cookies, keeping every other parameter.
 *
 * Third-party tags (analytics, ad pixels) read their campaign parameters from the
 * address bar after boot, so anything that is not ours must survive exactly as the
 * player arrived with it. Kept parameters are therefore passed through as raw
 * segments, in their original order, rather than re-serialised: re-encoding would
 * change values such as `a b` → `a+b` that a tag may compare verbatim.
 *
 * @param query - The raw query string without its leading `?`.
 * @param extraNames - The operator's third-party tracking parameters, which are saved as cookies too.
 * @returns The remaining query string without a leading `?`, or `""` when nothing is left.
 */
export function removeTrackingSearchParams(query: string, extraNames: ReadonlySet<string> = new Set()): string {
  return query
    .split("&")
    .filter((segment) => segment && !isTrackingSegment(segment, extraNames))
    .join("&");
}

/**
 * Builds the path to put in the address bar once the tracking parameters are
 * saved, keeping the hash and leaving no dangling `?`.
 *
 * Returns `null` when the query holds none of our tracking parameters, so a URL
 * that is not ours to clean is never rewritten — not even to tidy stray `&`s,
 * which third-party tags would otherwise see change.
 *
 * @param location - The current `pathname`, `search` and `hash`.
 * @param extraNames - The operator's third-party tracking parameters, which are saved as cookies too.
 * @returns The cleaned path, or `null` when the URL must stay untouched.
 */
export function pathWithoutTrackingSearchParams(
  location: Pick<Location, "pathname" | "search" | "hash">,
  extraNames: ReadonlySet<string> = new Set(),
): string | null {
  const query = location.search.replace(/^\?/, "");
  if (!query.split("&").some((segment) => isTrackingSegment(segment, extraNames))) {
    return null;
  }
  const remainingQuery = removeTrackingSearchParams(query, extraNames);
  return `${location.pathname}${remainingQuery ? `?${remainingQuery}` : ""}${location.hash}`;
}
