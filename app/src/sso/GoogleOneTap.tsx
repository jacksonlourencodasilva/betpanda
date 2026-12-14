import { useEffect, useRef } from "react";
import { useStore } from "react-redux";
import { useHistory } from "react-router";
import { addScript } from "../bootstrap-utils";
import { GoogleOneTapFrontendSettings, LoginResponseStatus, LoginType, SSOLoginRequest } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { PATH } from "../onboardingpage/modalview/UserModalController";
import { getPathType, setModalPath } from "../onboardingpage/modalview/utils";
import { AppState, useAppDispatch, useAppSelector } from "../RootReducer";
import { getLoggedIn, isUserInfoLoaded } from "../selectors/user-selectors";
import { loginWithSso } from "../user/UserActions";
import { useSsoContext } from "./SsoContext";
import { SsoLoginError, evaluateSsoResponseStatus } from "./ssoUtils";

const GOOGLE_IDENTITY_SCRIPT_URL = "https://accounts.google.com/gsi/client";

/** Payload Google hands to the `callback` registered in `initialize`. */
interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  nonce: string;
}

/** Subset of the Google Identity Services API used for the One Tap prompt. */
interface GoogleAccountsId {
  initialize: (configuration: GoogleIdConfiguration) => void;
  prompt: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

// addScript() appends a <script> unconditionally, so a remount would inject a
// second copy of the Google library. The promise is module scoped because the
// tag it represents outlives any single component instance.
let scriptLoad: Promise<void> | undefined;

function loadGoogleIdentityScript(): Promise<void> {
  if (!scriptLoad) {
    scriptLoad = addScript(GOOGLE_IDENTITY_SCRIPT_URL).catch((error: unknown) => {
      // Drop the cached rejection so a later visitor can retry the load.
      scriptLoad = undefined;
      throw error;
    });
  }
  return scriptLoad;
}

/** Resets module state — for use in tests only. */
export function _resetGoogleOneTapScriptLoader(): void {
  scriptLoad = undefined;
}

export interface GoogleOneTapProps {
  settings?: GoogleOneTapFrontendSettings;
}

/**
 * Shows Google's One Tap prompt to a logged-out visitor anywhere on the site.
 * Renders no chrome of its own — Google owns the prompt surface, its placement
 * and the cooldown that suppresses it after a dismissal.
 */
export function GoogleOneTap({ settings }: GoogleOneTapProps): null {
  const dispatch = useAppDispatch();
  const store = useStore<AppState>();
  const history = useHistory();
  const loggedIn = useAppSelector(getLoggedIn);
  const userInfoLoaded = useAppSelector(isUserInfoLoaded);
  const { setSsoResponseStatus } = useSsoContext();

  // One prompt per mount, flipped before the first await so a re-render while the
  // nonce or the script is still in flight cannot start a second attempt.
  const promptedRef = useRef(false);

  const clientId = settings?.clientId?.trim();
  const enabled = settings?.enabled === true && !!clientId;

  useEffect(() => {
    // getLoggedIn reads false both for an anonymous visitor and for a visitor
    // whose details have not come back yet, so the prompt waits for the user
    // state to actually resolve before deciding the visitor is logged out.
    if (!enabled || !clientId || !userInfoLoaded || promptedRef.current) {
      return;
    }
    // Claimed even for a visitor who is already signed in: logging out leaves the
    // component mounted with loggedIn false, and without this the prompt would fire
    // the instant they log out, offering to sign them straight back in.
    promptedRef.current = true;
    if (loggedIn) {
      return;
    }

    let cancelled = false;

    // The welcome otherwise opens only from the login and registration modals, and One Tap signs
    // the player in without either, so a new account would never see it. When one of those modals
    // is open, UserModalController opens the welcome itself; pushing it here too would leave a
    // second history entry that Back reopens.
    const openWelcomeForNewAccount = (): void => {
      const state = store.getState();
      const modalPath = getPathType(history.location.search);
      const welcomeHandledByModal = modalPath === PATH.LOGIN || modalPath === PATH.REGISTRATION || modalPath === PATH.REGISTER_SUCCESS;
      if (getLoggedIn(state) && state.user.modal?.newUser && !welcomeHandledByModal) {
        setModalPath({ path: { type: PATH.REGISTER_SUCCESS, modal: PATH.MODAL_TYPE }, history });
      }
    };

    const showPrompt = async (): Promise<void> => {
      try {
        const [{ nonce }] = await Promise.all([getContainer().getUserService().getOneTapNonce(), loadGoogleIdentityScript()]);

        // The backend binds the nonce to the session and rejects a credential
        // minted without it, so prompting without one can only end in a failed
        // login.
        if (cancelled || !nonce) {
          return;
        }

        const googleId = window.google?.accounts?.id;
        if (!googleId) {
          return;
        }

        googleId.initialize({
          client_id: clientId,
          callback: (response: GoogleCredentialResponse) => {
            if (!response.credential) {
              return;
            }
            const request: SSOLoginRequest = { loginType: LoginType.GOOGLE, credential: response.credential };
            // Empty raw query: One Tap returns the ID token inline, with none
            // of the redirect parameters the popup SSO flow carries.
            dispatch(loginWithSso(request, "")).then(openWelcomeForNewAccount, (error: unknown) => {
              // The visitor accepted the prompt, so a refusal has to be shown to them: the
              // platform can decline for reasons they can act on — blocked country,
              // self-exclusion, the registration cooldown. Routed into the same dialog the
              // popup flow uses rather than left in login state, which nothing renders.
              if (error instanceof SsoLoginError) {
                const status = evaluateSsoResponseStatus(error.responseStatus) ? error.responseStatus : LoginResponseStatus.AUTHENTICATION_FAILED;
                setSsoResponseStatus({ status, message: error.errorMessage || error.message });
                return;
              }
              // Deliberately not the thrown message. Anything that is not an SsoLoginError here is
              // a transport failure, and a visitor whose nonce expired would otherwise be shown
              // "Request failed with status code 403". An empty message lets the dialog fall back
              // to its own translated text.
              setSsoResponseStatus({ status: LoginResponseStatus.AUTHENTICATION_FAILED, message: "" });
            });
          },
          nonce,
        });
        googleId.prompt();
      } catch (error: unknown) {
        // Silent for the visitor — One Tap is a convenience path on a page they
        // came to for other reasons — but logged, because a failed nonce fetch, a
        // blocked library and a misconfigured client id are otherwise
        // indistinguishable from the feature simply being switched off.
        console.warn("[GoogleOneTap] prompt unavailable", error);
      }
    };

    void showPrompt();

    return () => {
      cancelled = true;
    };
  }, [enabled, clientId, userInfoLoaded, loggedIn, dispatch, setSsoResponseStatus, store, history]);

  return null;
}

export default GoogleOneTap;
