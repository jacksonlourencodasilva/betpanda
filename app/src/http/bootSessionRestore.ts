import { fetchUserInfo } from "../user/UserActions";
import type { AppDispatch } from "../RootReducer";

export interface BootSessionRestoreDeps {
  /** True only when the process runs in SESSION auth-mode (from GET /settings). */
  sessionAuth: boolean | undefined;
  /** Non-sensitive marker written on a prior JWT login/refresh in this browser. */
  hasRefreshHint: () => boolean;
  /** Trades the HttpOnly refresh cookie for a fresh access token, stored by the coordinator. */
  refresh: () => Promise<void>;
  dispatch: AppDispatch;
}

/**
 * Restores an authenticated session on a page reload, if one exists, without gating first paint.
 *
 * A browser whose last login issued a JWT is restored through its refresh cookie first, in either auth
 * mode. On a SESSION operator a refused refresh, or no refresh hint at all, falls back to probing the
 * HttpOnly session cookie, since that is where everyone else's identity lives. Every path rehydrates the
 * profile through fetchUserInfo (GET /user/details), which is the single place the registration-KYC gate
 * lives: a not-yet-verified player is left logged out and its token dropped, so no restore path can slip
 * past the gate an interactive login enforces.
 */
export function restoreSessionOnBoot(deps: BootSessionRestoreDeps): void {
  const { sessionAuth, hasRefreshHint, refresh, dispatch } = deps;

  // A JS-readable hint records that a JWT login once succeeded here (the refresh token itself is an
  // HttpOnly cookie), so anonymous visitors skip the network call entirely. It is checked first in
  // both modes because a SESSION operator can still log individual players in with a JWT. First paint
  // is not blocked on the refresh; the unauthenticated UI shows briefly and snaps to authenticated on
  // resolve.
  if (hasRefreshHint()) {
    refresh()
      .then(() => {
        // The coordinator has stored the fresh access token; the refresh response carries only the
        // token, no user payload, so identity is rehydrated from /user/details. fetchUserInfo also
        // applies the registration-KYC gate, so a pending player is not restored past it.
        dispatch(fetchUserInfo(true));
      })
      .catch(() => {
        // A terminal refresh failure has already cleared the JwtStore and its hint in the coordinator.
        // On a SESSION operator the hint may be stale — left by an earlier JWT login while the
        // player now holds a live session cookie — so the session probe still runs rather than
        // signing that player out.
        if (sessionAuth) {
          probeSession(dispatch);
        }
      });
    return;
  }

  if (sessionAuth) {
    probeSession(dispatch);
  }
}

/**
 * The identity lives only in the HttpOnly SESSION cookie, which JS cannot read, so the server is the
 * sole source of truth for who is calling. GET /user/details answers without a 401 for anonymous
 * callers, so an unauthenticated reload costs one harmless request. Dispatching fetchUserInfo rather
 * than loginResponse also leaves the post-login redirect disarmed, so a reload on any route never
 * navigates the player.
 */
function probeSession(dispatch: AppDispatch): void {
  dispatch(fetchUserInfo(true));
}
