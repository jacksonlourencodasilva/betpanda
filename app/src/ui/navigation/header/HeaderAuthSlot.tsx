import { ReactNode } from "react";
import { HeaderAuthState } from "./headerAuthState";

interface HeaderAuthSlotProps {
  authState: HeaderAuthState;
  /** Rendered while the header is pending; nothing when omitted. */
  pending?: ReactNode;
  loggedOut: ReactNode;
  loggedIn: ReactNode;
}

/**
 * The one place a site header renders its login-dependent content, so the pending, logged-out and
 * logged-in branches can never mount together.
 */
export function HeaderAuthSlot({ authState, pending = null, loggedOut, loggedIn }: HeaderAuthSlotProps): JSX.Element {
  if (authState.headerPending) {
    return <>{pending}</>;
  }
  return <>{authState.knownLoggedIn ? loggedIn : loggedOut}</>;
}
