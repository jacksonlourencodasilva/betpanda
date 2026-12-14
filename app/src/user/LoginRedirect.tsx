import { useEffect } from "react";
import { useHistory } from "react-router";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { VERIFY_EMAIL_MODAL_ADDRESS } from "../utils/LoggedInRedirect";
import { clearLoginRedirect } from "./UserActions";

const LoginRedirect = () => {
  // loginRedirectPending is set only by an interactive login (LOGIN_RESPONSE → LOGGED_IN); a
  // boot-time session restore (USER_INFO_RESPONSE on browser refresh) never sets it, so refreshing
  // on a non-lobby route no longer triggers the post-login redirect. See NS-2009.
  const loginRedirectPending = useAppSelector((state) => state.user.loginRedirectPending === true);
  const emailVerified = useAppSelector((state) => state.user.user?.emailVerified === true);
  const phoneNumberVerified = useAppSelector((state) => state.user.user?.phoneNumberVerified === true);
  const settings = useAppSelector((state) => state.settings.settings);
  const dispatch = useAppDispatch();
  const history = useHistory();

  useEffect(() => {
    if (!loginRedirectPending || !settings) return;
    // An interactive login leaves the user on the page they logged in from; the only navigation it
    // triggers is the unverified-channel gate. Either verified channel satisfies the requirement — a
    // phone-registered user verified by SMS has no email to verify — so the gate must not key on
    // emailVerified alone. The dispatch is unconditional so the pending flag can't survive to re-fire
    // the effect on a later state change.
    if (settings.requireUserChannelVerification && !emailVerified && !phoneNumberVerified) {
      history.replace(VERIFY_EMAIL_MODAL_ADDRESS);
    }
    dispatch(clearLoginRedirect());
  }, [loginRedirectPending, settings, emailVerified, phoneNumberVerified, history, dispatch]);

  return null;
};

export default LoginRedirect;
