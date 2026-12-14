const THIRD_PARTY_COOKIE_PREFIX = "ext_";

const TRACKING_COOKIE_MAX_AGE_SECONDS = 345600;

/** Writes a tracking cookie with the lifetime and scope every tracker shares. */
export function writeTrackingCookie(name: string, value: string | null, domain: string): void {
  document.cookie = `${name}=${value};max-age=${TRACKING_COOKIE_MAX_AGE_SECONDS};${domain};samesite=lax;path=/`;
}

/** The parameter names in the operator's comma-separated list, without surrounding whitespace or empty items. */
export function thirdPartyTrackingParamNames(configuredParams: string | undefined): string[] {
  return (configuredParams ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}

/**
 * Keeps the value of every URL parameter the operator configured for its third-party affiliate system
 * as cookie `ext_{name}`, with the same lifetime and last-touch overwrite as the built-in trackers.
 * The value is URI-encoded so that any character survives and none can end the cookie or add an attribute;
 * the backend decodes it, and decides at registration which names and values are stored on the player.
 */
export function setThirdPartyTrackingCookies(configuredParams: string | undefined, search: string, domain: string): void {
  const urlParams = new URLSearchParams(search);
  thirdPartyTrackingParamNames(configuredParams).forEach((name) => {
    const value = urlParams.get(name);
    if (value) {
      writeTrackingCookie(`${THIRD_PARTY_COOKIE_PREFIX}${name}`, encodeURIComponent(value), domain);
    }
  });
}
