import { useSelector } from "react-redux";
import { GlifeAuthCodePayload, UserInfo } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { getContainer } from "../ioc/IOCSetup";
import { AppState } from "../RootReducer";
import { getDeviceId } from "../utils/utils";
import ScriptLoader, { ScriptStatus } from "./ScriptLoader";

// DO NOT CHANGE THESE AS THEY MUST MATCH THE EVENTS IN THE GLIFE MINI PROGRAM
export enum GLIFE_EVENTS {
  ESTABLISH_COMMUNICATION = "ESTABLISH_COMMUNICATION",
  SEND_AUTH_CODE = "SEND_AUTH_CODE",
  START_DEPOSIT = "START_DEPOSIT",
  OPEN_EXTERNAL_LINK = "OPEN_EXTERNAL_LINK",
}
export enum GLIFE_RESULTS {
  NOT_INITIALIZED = "NOT_INITIALIZED",
  OK = "OK",
  ERROR = "ERROR",
}

export const USER_TIMED_OUT_ON_CONSENT_DATA_SHARING_CODE = "4004";
export const USER_DID_NOT_CONSENT_DATA_SHARING_CODE = "4005";
export const GLIFE_SCRIPT_ID = "glife-script";

const OVERRIDE_AUTH_CODE_KEY = "overrideAuthCode";

export const userDidNotConsentDataSharingError = (errorCode: string | undefined) => {
  return errorCode === USER_DID_NOT_CONSENT_DATA_SHARING_CODE || errorCode === USER_TIMED_OUT_ON_CONSENT_DATA_SHARING_CODE;
};

const isOverrideAuthCode = () => {
  try {
    return localStorage?.getItem(OVERRIDE_AUTH_CODE_KEY) != null;
  } catch (e) {
    return false;
  }
};
const setOverrideAuthCode = (enabled: boolean) => {
  try {
    if (enabled) {
      localStorage?.setItem(OVERRIDE_AUTH_CODE_KEY, "true");
    } else {
      localStorage?.removeItem(OVERRIDE_AUTH_CODE_KEY);
    }
  } catch (e) {
    e;
  }
};

class GlifeScriptSingleton {
  private static instance: GlifeScriptSingleton;
  private initialized = false;
  private results: { [key in GLIFE_EVENTS]?: GLIFE_RESULTS } = {
    [GLIFE_EVENTS.START_DEPOSIT]: GLIFE_RESULTS.NOT_INITIALIZED,
    [GLIFE_EVENTS.OPEN_EXTERNAL_LINK]: GLIFE_RESULTS.NOT_INITIALIZED,
  };
  private successCallbackSendAuthCode?: (userInfo: UserInfo) => void;
  private errorCallbackSendAuthCode?: (error: Error) => void;
  private postAuthCode?: (authCode: string, deviceId: string, authCodePayload: GlifeAuthCodePayload) => Promise<UserInfo>;

  static getInstance(): GlifeScriptSingleton {
    if (!GlifeScriptSingleton.instance) {
      GlifeScriptSingleton.instance = new GlifeScriptSingleton();
    }
    return GlifeScriptSingleton.instance;
  }

  initialize(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    handleDepositResult: (payload: any) => void,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    handleOpenExternalLinkResult: (payload: any) => void,
    successCallbackSendAuthCode?: (userInfo: UserInfo) => void,
    errorCallbackSendAuthCode?: (error: Error) => void,
    postAuthCode?: (authCode: string, deviceId: string, authCodePayload: GlifeAuthCodePayload) => Promise<UserInfo>,
    overrideAuthCode?: string | null,
  ) {
    if (this.initialized) return;

    if (successCallbackSendAuthCode) {
      this.successCallbackSendAuthCode = successCallbackSendAuthCode;
    }

    if (errorCallbackSendAuthCode) {
      this.errorCallbackSendAuthCode = errorCallbackSendAuthCode;
    }

    if (postAuthCode) {
      this.postAuthCode = postAuthCode;
    }

    if (overrideAuthCode) {
      setOverrideAuthCode(true);
      this.handleSendAuthCode({ authCode: overrideAuthCode });
    }

    const handleMessage = (e: { event: GLIFE_EVENTS; payload: Record<string, never> }) => {
      const { event, payload } = e;

      switch (event) {
        case GLIFE_EVENTS.SEND_AUTH_CODE:
          return this.handleSendAuthCode(payload);
        case GLIFE_EVENTS.START_DEPOSIT:
          return handleDepositResult(payload);
        case GLIFE_EVENTS.OPEN_EXTERNAL_LINK:
          return handleOpenExternalLinkResult(payload);
        case GLIFE_EVENTS.ESTABLISH_COMMUNICATION:
        default:
      }
    };

    ScriptLoader.loadScript("https://appx/web-view.min.js", GLIFE_SCRIPT_ID);

    ScriptLoader.subscribe(GLIFE_SCRIPT_ID, (status) => {
      if (status === ScriptStatus.DONE) {
        const my = (window as unknown as { my: { onMessage: (e: { event: GLIFE_EVENTS; payload: Record<string, never> }) => void } }).my;
        if (!my) {
          return;
        }
        my.onMessage = handleMessage;
        this.postMessage(GLIFE_EVENTS.ESTABLISH_COMMUNICATION, {});
      }
    });

    sessionStorage.setItem(GLIFE_SCRIPT_ID, "true");

    this.initialized = true;
  }

  async handleSendAuthCode(payload: GlifeAuthCodePayload) {
    try {
      // User has not consented to Gcash data sharing with mini program
      if (userDidNotConsentDataSharingError(payload?.authErrorScopes?.auth_user)) {
        throw new Error(payload?.authErrorScopes?.auth_user);
      }

      if (!payload.authCode) {
        throw new Error("Auth code is required");
      }

      const deviceId = await getDeviceId();

      const response: UserInfo = (await this.postAuthCode?.(payload.authCode, deviceId, payload)) as UserInfo;
      this.successCallbackSendAuthCode && this.successCallbackSendAuthCode(response);
    } catch (error) {
      this.errorCallbackSendAuthCode && this.errorCallbackSendAuthCode(error);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  postMessage(event: GLIFE_EVENTS, payload: any) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const my = (window as any).my;
    if (!my) {
      return;
    }

    my.postMessage({ event, payload });
  }

  getStatus(): ScriptStatus {
    return ScriptLoader.getStatus(GLIFE_SCRIPT_ID);
  }

  getResult(event: GLIFE_EVENTS): GLIFE_RESULTS {
    return this.results[event] as GLIFE_RESULTS;
  }

  setResult(event: GLIFE_EVENTS, result: GLIFE_RESULTS) {
    this.results[event] = result;
  }

  getHasBeenInitialized() {
    return this.initialized;
  }
}

const useGlifeCommunication = (
  successCallbackSendAuthCode?: (userInfo: UserInfo) => void,
  errorCallbackSendAuthCode?: (error: Error) => void,
  overrideAuthCode?: string | null,
) => {
  const isLoggedIn = useSelector((state: AppState) => state.user.status === LoginStatus.LOGGED_IN);

  const postAuthCode = async (authCode: string, deviceId: string, authCodePayload: GlifeAuthCodePayload) =>
    await getContainer().getUserService().sendGlifeAuthCode(authCode, deviceId, authCodePayload);
  const glifeScript = GlifeScriptSingleton.getInstance();

  const handleDepositResult = (payload: { result: GLIFE_RESULTS }) => {
    glifeScript.setResult(GLIFE_EVENTS.START_DEPOSIT, payload.result);
  };

  const handleOpenExternalLinkResult = (payload: { result: GLIFE_RESULTS }) => {
    glifeScript.setResult(GLIFE_EVENTS.OPEN_EXTERNAL_LINK, payload.result);
  };

  const handleStartDeposit = (paymentUrl: string) => {
    glifeScript.postMessage(GLIFE_EVENTS.START_DEPOSIT, { paymentUrl });
  };

  const handleOpenExternalLink = (linkURL: string) => {
    if (isOverrideAuthCode()) {
      window.open(linkURL);
    } else {
      glifeScript.postMessage(GLIFE_EVENTS.OPEN_EXTERNAL_LINK, { linkURL });
    }
  };

  // In normal flow we have a race condition where the first time this hook is called and the user is NOT logged in it will not have the callbacks set, because another component will initialize the hook without the callbacks set. Thus we cannot initialize the script until the hook is initialized with the callbacks.
  // When a user reloads the app and is already logged in, the script can be initialized without the callbacks, thus we have to check if the user is already logged in and initialize the script without the callbacks.

  // If a user is already logged in we will never use the auth code callbacks, thus we should initialize the script without the callbacks
  if (isLoggedIn && !glifeScript.getHasBeenInitialized()) {
    glifeScript.initialize(handleDepositResult, handleOpenExternalLinkResult);
  }

  // Else we MUST have callbacks to be able to log in the user with the auth code, thus we have to initialize the script with the callbacks
  if (!isLoggedIn && !glifeScript.getHasBeenInitialized() && successCallbackSendAuthCode && errorCallbackSendAuthCode && postAuthCode) {
    glifeScript.initialize(
      handleDepositResult,
      handleOpenExternalLinkResult,
      successCallbackSendAuthCode,
      errorCallbackSendAuthCode,
      postAuthCode,
      overrideAuthCode,
    );
  }

  return { handleStartDeposit, handleOpenExternalLink, getResult: glifeScript.getResult.bind(glifeScript) };
};

export default useGlifeCommunication;
