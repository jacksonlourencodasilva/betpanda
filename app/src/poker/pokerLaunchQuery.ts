import { LOCALE_REGEX } from "../i18n";

const STORAGE_KEY = "pokerLaunchQuery";
const POKER_SEGMENT = "poker";
const PLAY_SEGMENT = "play";

// The same pattern the router uses to decide its basename, so what counts as a
// locale prefix here cannot drift from what actually gets stripped from the path.
const LOCALE_SEGMENT = new RegExp(LOCALE_REGEX);

// The launch URL's operator and token tell poker who the player is, so only the
// platform may set them; a link carrying its own copy would otherwise put a
// second value in front of the client. They are dropped even when the platform
// carries them in the path instead of the query.
const PLATFORM_OWNED_PARAMETERS = new Set(["operator", "token"]);

// True while a query string captured during bootstrap has not yet been taken
// over by the landing route. The tracking-parameter cleanup removes parameters
// from the address bar between those two moments, so without this the landing
// route's own read would replace the captured value with a narrower one.
let bootstrapCapturePending = false;

function readStorage(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function store(search: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, search);
  } catch {
    // Storage is unavailable in private mode and when site data is blocked.
    // Losing the hand-off degrades targeting; throwing would break the launch.
  }
}

function discard(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // See store().
  }
}

// Lower-cased because the router matches routes case-insensitively, so "/Poker"
// reaches the landing route and must be treated as it.
function pathSegments(pathname: string): string[] {
  const segments = pathname
    .split("/")
    .filter((segment) => segment.length > 0)
    .map((segment) => segment.toLowerCase());
  return segments.length >= 2 && LOCALE_SEGMENT.test(segments[0]) ? segments.slice(1) : segments;
}

// While the app is running, the landing route is the only page whose query
// string may be recorded. It is reachable both bare and behind a locale prefix,
// but a bare last-segment match would also accept CMS-slugged routes such as
// "/promo/poker" and "/news/poker", whose query strings must never reach poker.
function isPokerLandingPath(pathname: string): boolean {
  const segments = pathSegments(pathname);
  return segments.length === 1 && segments[0] === POKER_SEGMENT;
}

// Linked to directly when the poker client should open straight away.
function isPokerPlayPath(pathname: string): boolean {
  const segments = pathSegments(pathname);
  return segments.length === 2 && segments[0] === POKER_SEGMENT && segments[1] === PLAY_SEGMENT;
}

// Anywhere inside the poker product, including the play route.
function isPokerPath(pathname: string): boolean {
  return pathSegments(pathname)[0] === POKER_SEGMENT;
}

// The cleanup only ever removes parameters from the URL it was given, so a
// query string whose every parameter is already in the capture is that same
// navigation observed afterwards, and the capture is the more complete record.
// Anything else belongs to a later visit and supersedes.
// Values are compared decoded so the check does not depend on the cleanup
// keeping each remaining parameter's raw encoding.
function isSubsetOfCapture(search: string, captured: string): boolean {
  const capturedParams = new URLSearchParams(captured);
  return Array.from(new URLSearchParams(search)).every(([key, value]) => capturedParams.getAll(key).includes(value));
}

// A lone "?" carries nothing worth forwarding.
function hasQuery(search: string): boolean {
  return search.length > 1;
}

function applyLocation(pathname: string, search: string): boolean {
  if (!isPokerLandingPath(pathname) || !hasQuery(search)) {
    discard();
    return false;
  }
  store(search);
  return true;
}

// Runs during bootstrap, before the tracking-parameter cleanup removes the
// tracking parameters from the address bar. Any later read — including from the
// lazily mounted landing route — sees the query string without them whenever a
// tracking parameter was present.
export function capturePokerLaunchQueryAtBootstrap(): void {
  if (typeof window === "undefined") {
    return;
  }
  const { pathname, search } = window.location;
  // A logged-out player is sent from the play route to the landing route, whose
  // mount sees a bare address bar. Leaving the capture pending keeps that mount
  // from discarding it, exactly as for a capture taken on the landing route.
  if (isPokerPlayPath(pathname) && hasQuery(search)) {
    store(search);
    bootstrapCapturePending = true;
    return;
  }
  // Reloading deeper in the poker product — the play route, typically — must not
  // throw away what the landing route recorded. Only entering somewhere outside
  // poker means the stored query no longer belongs to where the player is.
  if (isPokerPath(pathname) && !isPokerLandingPath(pathname)) {
    bootstrapCapturePending = false;
    return;
  }
  bootstrapCapturePending = applyLocation(pathname, search);
}

// Runs when the landing route mounts. The route deliberately does not call this
// again while it stays mounted — its query string gets rewritten in place by
// unrelated UI state, which is not a new visit.
//
// On the first mount after a bootstrap capture the address bar has already been
// narrowed by the tracking-parameter cleanup, so the capture is the fuller record
// of that same arrival and is kept whenever what remains is a subset of it. Any
// other mount records what it was given, which is also what clears a value left
// behind by an earlier visit in the same tab.
//
// The location is passed in rather than read from `window` so the decision is made
// against the location the route actually rendered for, and stays testable without
// mutating globals.
export function recordPokerLaunchQueryOnLandingRoute(pathname: string, search: string): void {
  const captured = bootstrapCapturePending ? readStorage() : "";
  bootstrapCapturePending = false;
  if (hasQuery(captured) && isSubsetOfCapture(search, captured)) {
    return;
  }
  applyLocation(pathname, search);
}

// Compared decoded and case-insensitively, because the poker client's own
// parsing is not ours to rely on: "Token" or "%74oken" must not slip through.
function parameterName(pair: string): string {
  const name = pair.split("=", 1)[0].replace(/\+/g, " ");
  try {
    return decodeURIComponent(name).toLowerCase();
  } catch {
    return name.toLowerCase();
  }
}

function parameterNames(url: string): Set<string> {
  const queryStart = url.indexOf("?");
  return new Set(
    queryStart === -1
      ? []
      : url
          .substring(queryStart + 1)
          .split("&")
          .map(parameterName),
  );
}

// Any parameter the platform already put on the launch URL, such as embedded,
// keeps the platform's value for the same reason operator and token do.
function withoutPlatformOwnedParameters(query: string, url: string): string {
  const platformSet = parameterNames(url);
  return query
    .split("&")
    .filter((pair) => {
      const name = parameterName(pair);
      return !PLATFORM_OWNED_PARAMETERS.has(name) && !platformSet.has(name);
    })
    .join("&");
}

// Apart from the parameters the platform owns, the recorded query string is
// forwarded verbatim so that tournament targeting and affiliate attribution both
// survive into the poker client.
export function consumePokerLaunchQuery(url: string): string {
  // A capture taken on the play route is never consumed by a landing-route mount
  // when the player is already logged in, so the launch consumes it instead;
  // otherwise a later bare visit to the landing route would keep it alive. The
  // stored query itself stays, so reloading the play route launches with it again.
  bootstrapCapturePending = false;
  const launchQuery = readStorage();
  if (!hasQuery(launchQuery)) {
    return url;
  }
  const query = withoutPlatformOwnedParameters(launchQuery.startsWith("?") ? launchQuery.substring(1) : launchQuery, url);
  if (query.length === 0) {
    return url;
  }
  const separator = url.indexOf("?") === -1 ? "?" : "&";
  return `${url}${separator}${query}`;
}
