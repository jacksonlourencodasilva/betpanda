export type HeaderAuthState = { headerPending: true; knownLoggedIn: undefined } | { headerPending: false; knownLoggedIn: boolean };

/**
 * The navbar is sticky in normal flow, so a header must take its space from first paint or the
 * page content jumps down when it appears. Until the logo and the auth state are known the header
 * is pending: it renders hidden and mounts no login or logged-in UI for a player whose auth state
 * is still loading. Each header decides when its logo is ready; a failed or empty GLOBAL counts as
 * ready, since no logo is coming.
 */
export function resolveHeaderAuthState(loggedIn: boolean | undefined, logoReady: boolean): HeaderAuthState {
  if (!logoReady || loggedIn === undefined) {
    return { headerPending: true, knownLoggedIn: undefined };
  }
  return { headerPending: false, knownLoggedIn: loggedIn };
}
