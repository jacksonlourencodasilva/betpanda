import { deviceDetect } from "react-device-detect";
import { Dispatch } from "redux";
import { BonusActionTypes } from "../bonus/BonusActions";
import { onUserDeposit, onUserLogin, onUserRegistered, onUserWithdrawApproved } from "../events/UserEvents";
import {
  AccountBalance,
  AppMode,
  BalanceAndBonus,
  BonusOffer,
  DetailedInvitation,
  InvitationMaxLimit,
  KycFunctionType,
  KycStatus,
  LoginResponse,
  LoginResponseStatus,
  LoginVerification,
  ManualLoginRequest,
  MultiFactorAuthProvider,
  NextUpcomingCashback,
  PasswordViolation,
  ReCaptchaAction,
  RegistrationRequest,
  RegistrationResponse,
  ResetPasswordRequest,
  Settings,
  SSOLoginRequest,
  Status,
  TokenLoginRequest,
  UserBonusView,
  UserInfo,
  UserLevelView,
  UserMessage,
  UserMessageType,
} from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { isRegistrationKycPending } from "../core/kyc/kycUtils";
import { executeCaptcha, isReCaptchaActionEnabled } from "../ReCaptcha";
import { AppDispatch, AppState } from "../RootReducer";
import { getAppContext } from "../selectors/settings-selectors";
import { setBalanceUpdateFrequency, SettingsActionTypes, updateCountry } from "../settings/SettingsActions";
import { BalanceUpdateFrequency, defaultBalanceUpdateFrequency } from "../ui/BalanceUpdater";
import { LAST_SELECTED_CURRENCY_KEY, LoginError } from "./UserReducer";
import { ResetPasswordChannel, UserService } from "./UserService";
import { BAD_TOKEN_MESSAGE_KEY, SERVICE_UNAVAILABLE_MESSAGE_KEY } from "./loginErrorMessages";
import { passwordViolationMessage } from "./ui/utils";
import { MessageActionType } from "../messages/MessageActions";
import { SsoLoginError, SSO_STATUS_TRANSLATION_MAP, getSsoErrorMessage, evaluateSsoResponseStatus } from "../sso/ssoUtils";

export enum UserActionTypes {
  LOGIN_REQUEST = "@user/login/request",
  CLEAR_LOGIN_ERROR_MESSAGE = "@user/login/error/clear-message",
  LOGIN_RESPONSE = "@user/login/response",
  MFA_VERIFICATION = "@user/login/mfa_required",
  MFA_VERIFICATION_ERROR = "@user/login/mfa_error",
  MFA_RESET = "@user/login/mfa_reset",
  LOGIN_ERROR = "@user/login/error",
  CLEAR_LOGIN_REDIRECT = "@user/login/clear-redirect",
  TERMS_VERSION_ACCEPT_REQUIRED = "@user/login/terms_accept_required",
  TERMS_VERSION_DECLINED = "@user/login/terms_declined",
  FACEBOOK_LOGIN_START = "@user/login/facebook/start",
  FACEBOOK_LOGIN_RESPONSE = "@user/login/facebook/response",
  FACEBOOK_LOGIN_CANCELED = "@user/login/facebook/canceled",
  LOGOUT = "@user/logout",
  SHOW_LOGIN = "@user/show-login",
  SHOW_MENU_MOBILE = "@user/show-menu-mobile",
  SHOW_BALANCE_DROPDOWN = "@user/show-balance-dropdown",
  BALANCE_REQUEST = "@user/balance/request",
  BALANCE_RESPONSE = "@user/balance/response",
  BALANCE_ERROR = "@user/balance/error",
  USER_INFO_REQUEST = "@user/info/request",
  USER_INFO_RESPONSE = "@user/info/response",
  USER_INFO_ERROR = "@user/info/error",
  REGISTER_REQUEST = "@user/register/request",
  REGISTER_RESPONSE = "@user/register/response",
  REGISTER_ERROR = "@user/register/error",
  REQUEST_RECOVER_PASSWORD = "@user/requestresetpassword/request",
  REQUEST_RECOVER_PASSWORD_ERROR = "@user/requestresetpassword/error",
  RESET_PASSWORD_REQUEST = "@user/resetpassword/request",
  RESET_PASSWORD_RESPONSE = "@user/resetpassword/response",
  RESET_PASSWORD_ERROR = "@user/resetpassword/error",
  RESET_PASSWORD_CLEAR = "@user/resetpassword/clear",
  SET_ACTIVE_CURRENCY = "@user/activeCurrency",
  SET_SHOW_BALANCE = "@user/showbalance",
  VERIFY_EMAIL_REQUEST = "@user/verifyEmail/request",
  VERIFY_EMAIL_RESPONSE = "@user/verifyEmail/response",
  VERIFY_EMAIL_ERROR = "@user/verifyEmail/error",
  VERIFY_RESET = "@user/verifyEmail/reset",
  VERIFY_CHANNEL_CODE_REQUEST = "@user/verifyChannelCode/request",
  VERIFY_CHANNEL_CODE_RESPONSE = "@user/verifyChannelCode/response",
  VERIFY_CHANNEL_CODE_ERROR = "@user/verifyChannelCode/error",
  SET_MATI_STATUS = "@user/metamapstatus/set",
  SET_APP_MODE = "@user/set/appMode",
  SET_PENDING_PROMO_CODE = "@user/set/pending-promo-code",
  SHOW_PUSH_PROMPT = "@user/show-push-prompt",
  SHOW_IOS_INSTALL_GUIDE = "@user/show-ios-install-guide",
  SET_NEW_USER = "@user/set/new-user",
  LEVEL_VIEW_REQUEST = "@user/levelView/request",
  LEVEL_VIEW_RESPONSE = "@user/levelView/response",
  SET_USER_COUNTRY = "@user/country",
  SET_USER_MODAL = "@user/modal",
  MANUAL_APPROVAL_REQUIRED = "@user/login/manualApprovalRequired",
  CLEAR_MANUAL_APPROVAL = "@user/login/manualApprovalClear",
  CASHBACK_REQUEST = "@user/cashback/request",
  CASHBACK_RESPONSE = "@user/cashback/response",
  CASHBACK_ERROR = "@user/cashback/error",
  TEMP = "@user/temp/metamap",
  GET_USER_REFERRALS_REQUEST = "@user/getReferrals/request",
  GET_USER_REFERRALS_RESPONSE = "@user/getReferrals/response",
  GET_USER_REFERRALS_ERROR = "@user/getReferrals/error",
  GET_USER_INVITATIONS_MAX_LIMIT_REQUEST = "@user/getInvitations/maxLimit/request",
  GET_USER_INVITATIONS_MAX_LIMIT_RESPONSE = "@user/getInvitations/maxLimit/response",
  GET_USER_INVITATIONS_MAX_LIMIT_ERROR = "@user/getInvitations/maxLimit/error",
  SET_USER_KYC_STATUS = "@user/set/kycStatus",
  SET_USER_KYC_FUNCTIONS = "@user/set/kycFunctions",
  SET_MANUAL_LOGIN_REQUEST = "@user/set/manualLoginRequest",
  SET_USER_UID = "@user/set/userUid",
}

const LOGIN_TOKEN_KEYS = { token: "token", salt: "salt", refId: "tokenRefId" } as const;

const readStoredLoginToken = () => ({
  token: localStorage.getItem(LOGIN_TOKEN_KEYS.token),
  salt: localStorage.getItem(LOGIN_TOKEN_KEYS.salt),
  refId: localStorage.getItem(LOGIN_TOKEN_KEYS.refId),
});

/**
 * Persists the long-lived login token so the PWA can exchange it for a session on next launch.
 *
 * The ref id only serves token management (revoking on logout, marking this device in the token
 * list) while the exchange itself needs token + salt, so a missing ref id must not discard the
 * credential.
 */
const storeLoginToken = (response: UserInfo) => {
  if (!response.token || !response.secret) {
    return;
  }
  localStorage.setItem(LOGIN_TOKEN_KEYS.token, response.token);
  localStorage.setItem(LOGIN_TOKEN_KEYS.salt, response.secret);
  if (response.tokenRefId) {
    localStorage.setItem(LOGIN_TOKEN_KEYS.refId, response.tokenRefId.toString());
  }
};

const clearStoredLoginToken = () => {
  localStorage.removeItem(LOGIN_TOKEN_KEYS.token);
  localStorage.removeItem(LOGIN_TOKEN_KEYS.salt);
  localStorage.removeItem(LOGIN_TOKEN_KEYS.refId);
};

export interface BalanceResponse {
  balances: AccountBalance[];
  activeCurrency?: string;
  bonusOffers: BonusOffer[];
  activeBonuses: UserBonusView[];
  messages?: UserMessage[];
}

export type UserAction =
  | { type: UserActionTypes.LOGIN_REQUEST; request: ManualLoginRequest }
  | { type: UserActionTypes.SHOW_LOGIN; show: boolean }
  | { type: UserActionTypes.SHOW_MENU_MOBILE; show: boolean }
  | { type: UserActionTypes.SHOW_BALANCE_DROPDOWN; show: boolean }
  | { type: UserActionTypes.LOGIN_RESPONSE; response: UserInfo; triggersLoginRedirect: boolean }
  | { type: UserActionTypes.LOGIN_ERROR; error: LoginError; messageKey?: string }
  | { type: UserActionTypes.CLEAR_LOGIN_ERROR_MESSAGE }
  | { type: UserActionTypes.CLEAR_LOGIN_REDIRECT }
  | { type: UserActionTypes.LOGOUT }
  | { type: UserActionTypes.BALANCE_REQUEST }
  | { type: UserActionTypes.BALANCE_RESPONSE; response: BalanceResponse; login: boolean }
  | { type: UserActionTypes.BALANCE_ERROR; error: Error }
  | { type: UserActionTypes.USER_INFO_REQUEST }
  | { type: UserActionTypes.USER_INFO_RESPONSE; info: UserInfo }
  | { type: UserActionTypes.USER_INFO_ERROR; error: Error }
  | { type: UserActionTypes.REGISTER_REQUEST }
  | { type: UserActionTypes.REGISTER_RESPONSE; response: RegistrationResponse }
  | { type: UserActionTypes.REGISTER_ERROR; error: Error }
  | { type: UserActionTypes.REQUEST_RECOVER_PASSWORD; channel: ResetPasswordChannel; address: string }
  | { type: UserActionTypes.REQUEST_RECOVER_PASSWORD_ERROR; error: Error; channel: ResetPasswordChannel }
  | { type: UserActionTypes.RESET_PASSWORD_REQUEST; request: ResetPasswordRequest }
  | { type: UserActionTypes.RESET_PASSWORD_RESPONSE; response: Status; channel: ResetPasswordChannel }
  | { type: UserActionTypes.RESET_PASSWORD_ERROR; error: Error }
  | { type: UserActionTypes.RESET_PASSWORD_CLEAR }
  | { type: UserActionTypes.SET_ACTIVE_CURRENCY; activeCurrency: string }
  | { type: UserActionTypes.SET_SHOW_BALANCE; show: boolean }
  | { type: UserActionTypes.VERIFY_EMAIL_REQUEST; newDevice?: boolean }
  | { type: UserActionTypes.VERIFY_EMAIL_RESPONSE; request: ManualLoginRequest }
  | { type: UserActionTypes.VERIFY_EMAIL_ERROR }
  | { type: UserActionTypes.VERIFY_RESET }
  | { type: UserActionTypes.VERIFY_CHANNEL_CODE_REQUEST }
  | { type: UserActionTypes.VERIFY_CHANNEL_CODE_RESPONSE }
  | { type: UserActionTypes.VERIFY_CHANNEL_CODE_ERROR; error: Error }
  | { type: UserActionTypes.FACEBOOK_LOGIN_START }
  | { type: UserActionTypes.FACEBOOK_LOGIN_RESPONSE; response: { status: string; authResponse?: { accessToken: string } } }
  | { type: UserActionTypes.FACEBOOK_LOGIN_CANCELED }
  | { type: UserActionTypes.SET_MATI_STATUS; status: KycStatus }
  | { type: UserActionTypes.SET_APP_MODE; appMode?: AppMode }
  | { type: UserActionTypes.SET_PENDING_PROMO_CODE; pendingPromoCode: string | null }
  | { type: UserActionTypes.SHOW_PUSH_PROMPT; show: boolean }
  | { type: UserActionTypes.SHOW_IOS_INSTALL_GUIDE; show: boolean }
  | { type: UserActionTypes.MFA_VERIFICATION; provider: MultiFactorAuthProvider; username: string; password: string }
  | { type: UserActionTypes.MFA_VERIFICATION_ERROR }
  | { type: UserActionTypes.MFA_RESET }
  | { type: UserActionTypes.LEVEL_VIEW_REQUEST }
  | { type: UserActionTypes.LEVEL_VIEW_RESPONSE; response: UserLevelView }
  | { type: UserActionTypes.TERMS_VERSION_ACCEPT_REQUIRED; versionToAccept: string; request: ManualLoginRequest }
  | { type: UserActionTypes.TERMS_VERSION_DECLINED }
  | { type: UserActionTypes.MANUAL_APPROVAL_REQUIRED }
  | { type: UserActionTypes.CLEAR_MANUAL_APPROVAL }
  | { type: UserActionTypes.SET_USER_MODAL; verification: boolean; newUser: boolean }
  | { type: UserActionTypes.CASHBACK_REQUEST }
  | { type: UserActionTypes.CASHBACK_RESPONSE; response: NextUpcomingCashback[] }
  | { type: UserActionTypes.CASHBACK_ERROR; error: Error }
  | { type: UserActionTypes.TEMP; temp: RegistrationRequest }
  | { type: UserActionTypes.GET_USER_REFERRALS_REQUEST }
  | { type: UserActionTypes.GET_USER_REFERRALS_RESPONSE; response: DetailedInvitation }
  | { type: UserActionTypes.GET_USER_REFERRALS_ERROR; error: string }
  | { type: UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_REQUEST }
  | { type: UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_RESPONSE; response: InvitationMaxLimit }
  | { type: UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_ERROR; error: string }
  | { type: UserActionTypes.SET_USER_KYC_STATUS; kycStatus?: KycStatus }
  | { type: UserActionTypes.SET_USER_KYC_FUNCTIONS; kycFunctions: KycFunctionType[] }
  | { type: UserActionTypes.SET_MANUAL_LOGIN_REQUEST; manualLoginRequest: ManualLoginRequest }
  | { type: UserActionTypes.SET_USER_UID; userUid: string };

export const setTempUser = (tempUser: RegistrationRequest) => ({ type: UserActionTypes.TEMP, temp: tempUser });

export const handleModalPath = (verification: boolean, newUser: boolean): UserAction => {
  return { type: UserActionTypes.SET_USER_MODAL, verification: verification, newUser: newUser };
};

export const setShowIOSGuide = (show: boolean): UserAction => {
  return { type: UserActionTypes.SHOW_IOS_INSTALL_GUIDE, show: show };
};

export const setMetamapStatus = (status: KycStatus) => ({ type: UserActionTypes.SET_MATI_STATUS, status: status });

export const setAppMode = (enabled: AppMode) => ({ type: UserActionTypes.SET_APP_MODE, appMode: enabled });

export const setPendingPromoCode = (pendingPromoCode: string | null): UserAction => ({
  type: UserActionTypes.SET_PENDING_PROMO_CODE,
  pendingPromoCode,
});

export const loginWithFacebook = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: UserActionTypes.FACEBOOK_LOGIN_START });
    const res = await getContainer().getFacebookApi().login();
    dispatch({ type: UserActionTypes.FACEBOOK_LOGIN_RESPONSE, response: res });
    if (res.status == "connected") {
      try {
        const loginResult = await getContainer().getUserService().facebookLogin(res.authResponse.accessToken);
        // A 200 without the login envelope is not a usable session — fail loudly (into the catch
        // below) rather than fabricate a logged-in state from an empty profile.
        if (!loginResult.user) {
          throw new Error("facebook login response missing user envelope");
        }
        const response: UserInfo = loginResult.user;

        if (response.loggedIn === false) {
          dispatch(loginError(LoginError.FB_EMAIL_ALREADY_EXIST));
        } else {
          response.loggedIn = true;
          getContainer().getJwtStore().applyLoginToken(loginResult.accessToken);
          dispatch(loginResponse(response));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(fetchBalance(true) as any);
        }
      } catch (_e: unknown) {
        dispatch(loginError(LoginError.INVALID_USER_OR_PASSWORD));
      }
    } else if (res.status == "unknown") {
      dispatch({ type: UserActionTypes.FACEBOOK_LOGIN_CANCELED });
    }
  };
};

export const showMenuMobile = (show: boolean): UserAction => ({ type: UserActionTypes.SHOW_MENU_MOBILE, show: show });
export const showBalanceDropdown = (show: boolean): UserAction => ({ type: UserActionTypes.SHOW_BALANCE_DROPDOWN, show: show });
export const showLogin = (show: boolean): UserAction => ({ type: UserActionTypes.SHOW_LOGIN, show: show });
export const showPushPrompt = (show: boolean): UserAction => ({ type: UserActionTypes.SHOW_PUSH_PROMPT, show: show });
export const loginRequest = (request: ManualLoginRequest): UserAction => {
  // let homescreen:boolean = (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches);
  const updatedReq = request;
  // updatedReq.homescreen = homescreen;
  return { type: UserActionTypes.LOGIN_REQUEST, request: updatedReq };
};

export const mfaRequired = (provider: MultiFactorAuthProvider, username?: string, password?: string) => {
  return { type: UserActionTypes.MFA_VERIFICATION, provider: provider, username: username, password: password };
};
export const mfaFailed = () => {
  return { type: UserActionTypes.MFA_VERIFICATION_ERROR };
};
export const resetMfa = () => {
  return { type: UserActionTypes.MFA_RESET };
};

export const termsAcceptRequired = (versionToAccept: string, request: ManualLoginRequest) => {
  return { type: UserActionTypes.TERMS_VERSION_ACCEPT_REQUIRED, versionToAccept: versionToAccept, request: request };
};

export const termsAccepted = () => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    const user = getState().user;
    const loginRequest = { ...user.manualLoginRequest, termsVersionToAccept: user.versionToAccept };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(login(loginRequest) as any);
  };
};

export const termsDeclined = () => {
  return { type: UserActionTypes.TERMS_VERSION_DECLINED };
};

// triggersLoginRedirect carries the boot-vs-interactive intent from the dispatch site: an
// interactive login (the default) arms the post-login redirect; a boot-time session restore must
// pass false so a browser refresh does not redirect. The distinction cannot be made at the reducer
// because both paths dispatch the identical LOGIN_RESPONSE. See NS-2009 (and load.tsx, the one
// boot-restore caller that passes false).
export const loginResponse = (response: UserInfo, triggersLoginRedirect = true): UserAction => {
  if (response.loggedIn && response.userUid) {
    onUserLogin(response.userUid);
  }
  return { type: UserActionTypes.LOGIN_RESPONSE, response: response, triggersLoginRedirect };
};

export const loginError = (error: LoginError, messageKey?: string): UserAction => ({ type: UserActionTypes.LOGIN_ERROR, error, messageKey });
export const clearLoginErrorMessage = (): UserAction => ({ type: UserActionTypes.CLEAR_LOGIN_ERROR_MESSAGE });
export const clearLoginRedirect = (): UserAction => ({ type: UserActionTypes.CLEAR_LOGIN_REDIRECT });
export const logout = () => {
  const { token, salt, refId } = readStoredLoginToken();

  return async (dispatch: Dispatch) => {
    const userService: UserService = getContainer().getUserService();
    // Revoking server-side needs the ref id, but the stored credential must be dropped either
    // way — keeping token + salt after a logout would leave a usable login behind.
    if (refId) {
      try {
        await userService.clearUserLoginToken(Number(refId));
      } catch (_error) {
        // Warning: error while deleting token
      }
    }
    if (token || salt) {
      clearStoredLoginToken();
      localStorage.removeItem("LAST_VISITED_ROUTE");
    }

    try {
      // Keep the access token in the store across this call: the server reads the refresh-chain id
      // from the Bearer to revoke it, so clearing the token first leaves the chain alive until its
      // TTL. The store is cleared in finally, so local state is dropped even when the call fails.
      await userService.logout();

      if ("credentials" in navigator) {
        if (!localStorage.getItem("disableCredentials")) {
          const nav: Navigator = navigator;
          nav.credentials?.preventSilentAccess?.();
        }
      }
    } catch (_e) {
      // Exception when trying to logout
    } finally {
      getContainer().getJwtStore().clear();
    }

    dispatch({ type: UserActionTypes.LOGOUT });
  };
};

export const fetchBalance = (login = false, handleUnavailable = false, currencies?: string[], skipBalance = false) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: UserActionTypes.BALANCE_REQUEST });
    try {
      const userService: UserService = getContainer().getUserService();
      const balances: BalanceAndBonus = await userService.fetchBalances(currencies, skipBalance);
      const messages = balances.messages && balances.messages.messages ? balances.messages.messages : [];
      messages.forEach((um: UserMessage) => {
        if (um.read == false) {
          if (um.meta?.type == UserMessageType.DEPOSIT_COMPLETE) {
            const data = um.meta.data;
            const user = getState()?.user?.user;
            const userUid = user?.userUid;
            if (data && userUid) {
              void onUserDeposit(
                userUid,
                data.amount,
                data.currency,
                data.amountEur,
                data.firstDeposit,
                data.provider,
                data.paymentUid,
                user?.email,
                user?.phoneNumber,
              );
            }
          } else if (um.meta?.type == UserMessageType.WITHDRAW_APPROVED) {
            const data = um.meta.data;
            const userUid = getState()?.user?.user?.userUid;
            if (data && userUid) {
              onUserWithdrawApproved(userUid, data.amount, data.currency, data.amountEur, data.provider, data.paymentUid);
            }
          }
        }
      });
      dispatch({
        type: UserActionTypes.BALANCE_RESPONSE,
        login: login,
        response: {
          messages: messages,
          bonusOffers: balances.activeOfferList,
          activeBonuses: balances.activeBonusList,
          balances: balances.accountBalanceList,
        },
      });
      if (balances.messages?.unreadMessages) {
        dispatch({ type: MessageActionType.SET_UNREAD_MESSAGES, unread: balances.messages?.unreadMessages });
      }
      if (balances.activeBonusList) {
        dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_RESPONSE, activeBonuses: balances.activeBonusList });
      }
      if (balances.currencyDefinitionList) {
        dispatch({ type: SettingsActionTypes.UPDATE_CURRENCIES, payload: balances.currencyDefinitionList });
      }
      if (balances.activeOfferList) {
        dispatch({ type: BonusActionTypes.BONUS_OFFERS_RESPONSE, offers: balances.activeOfferList });
      }
    } catch (e: unknown) {
      const error = e as { response?: { status: number } };
      if (error.response?.status == 401) {
        const userService: UserService = getContainer().getUserService();
        await userService.logout();
        dispatch({ type: UserActionTypes.LOGOUT });
      } else if (error.response?.status == 503 && handleUnavailable === true) {
        document.location?.reload();
      } else {
        dispatch({ type: UserActionTypes.BALANCE_ERROR, error: e as Error });
      }
    }
  };
};
export const fetchUserInfo = (login = false) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: UserActionTypes.USER_INFO_REQUEST });
    try {
      const userService: UserService = getContainer().getUserService();
      await userService.fetchUserInfo().then((userInfo) => {
        const kycPending = isRegistrationKycPending(userInfo.kycFunctions, userInfo.kycStatus);
        if (userInfo.loggedIn !== false && !kycPending) {
          userInfo.loggedIn = true;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(fetchBalance(login) as any);
        } else if (kycPending) {
          // The registration-KYC gate must hold on every path that can establish a session, not only
          // interactive login and the boot restore. The user panel fetches this unconditionally on
          // mount, so a refresh would otherwise re-authenticate a not-yet-verified player through the
          // surviving refresh cookie. Force the account unauthenticated and drop the JWT.
          userInfo.loggedIn = false;
          getContainer().getJwtStore().clear();
        }
        dispatch({ type: UserActionTypes.USER_INFO_RESPONSE, info: userInfo });
        if (!getState().settings?.country && userInfo.country) {
          dispatch(updateCountry(userInfo.country));
        }
      });
    } catch (e: unknown) {
      dispatch({ type: UserActionTypes.USER_INFO_ERROR, error: e as Error });
    }
  };
};

export const updateUserDetails = (attributes: { [key: string]: string }) => {
  return async (dispatch: Dispatch) => {
    const userService = getContainer().getUserService();
    // if(!attributes.screenName) {
    //     throw new SubmissionError({_error : "forms.screenName.invalid"})
    // }
    try {
      const resp = await userService.updateUser(attributes);
      dispatch({ type: UserActionTypes.USER_INFO_RESPONSE, info: resp });
    } catch (e: unknown) {
      const error = e as { message?: string };
      dispatch({ type: UserActionTypes.USER_INFO_ERROR, error: Error });
      if (error.message === "Request failed with status code 409") {
        throw new FormSubmissionError(t("forms.ScreenNameAlreadyExist"));
      } else {
        throw new FormSubmissionError(error.message ?? "");
      }
    }
  };
};
export const updateUserSettings = (key: string, value: string) => {
  return async () => {
    // console.log("updateUserSettings ", value);
    const userService = getContainer().getUserService();
    try {
      await userService.updateUserSettings(key, value);
    } catch (_e: unknown) {
      // Error updating user settings
    }
  };
};

export class FormSubmissionError extends Error {
  field?: string;
  constructor(msg: string, field?: string) {
    super(msg);
    this.field = field;
  }
}

export const registerAccount = async (request: RegistrationRequest, settings?: Settings): Promise<RegistrationResponse> => {
  const userService: UserService = getContainer().getUserService();
  let response: RegistrationResponse;
  let captchaToken: string | undefined;

  if (isReCaptchaActionEnabled(ReCaptchaAction.register, settings)) {
    try {
      captchaToken = await executeCaptcha(ReCaptchaAction.register, settings?.reCaptchaSettings?.siteKey);
    } catch (_e: unknown) {
      throw new FormSubmissionError(t("user.invalid-recapcha") as string);
    }
  }

  try {
    response = await userService.register(request, captchaToken);
  } catch (e: unknown) {
    const error = e as { message?: string; response?: { data?: string } };
    if (error.message === "Request failed with status code 429") {
      throw new FormSubmissionError(t("forms.verifyEmail.errorCode429") as string);
    } else if (error.response && error.response.data === "invalid captcha") {
      throw new FormSubmissionError(t("user.invalid-recapcha") as string);
    } else {
      throw new FormSubmissionError(error.message || "Registration failed");
    }
  }

  if (response.status == Status.SUCCESS) {
    if (response.userInfo?.userUid) {
      localStorage.setItem("userId", response.userInfo.userUid);
      void onUserRegistered(response.userInfo.userUid, response.userInfo.email, response.userInfo.phoneNumber);
    }
    //Add acquisition Script!
    if (settings?.acquisitionScript && settings?.acquisitionScript.length > 0) {
      try {
        const acquisitionScripts = settings.acquisitionScript.split("\n");
        if (acquisitionScripts.length > 0) {
          acquisitionScripts.forEach((url) => {
            const acquisitionScript = document.createElement("script");
            acquisitionScript.src = url;
            document.body.appendChild(acquisitionScript);
          });
        }
      } catch (_e) {
        // Error in post-registration processing
      }
    }
  } else if (response.status == Status.SCREEN_NAME_EXIST) {
    throw new FormSubmissionError(t("user.screenname-taken") as string);
  } else if (response.status === Status.INVALID_PROMO_CODE) {
    throw new FormSubmissionError(t("user.invalid-promo-code") as string, response.field);
  } else if (response.status == Status.EMAIL_EXIST) {
    throw new FormSubmissionError(t("user.email-exists") as string, response.field);
  } else if (response.status == Status.PHONE_EXIST) {
    throw new FormSubmissionError(t("user.phone-exists") as string, response.field);
  } else if (response.status == Status.UNDER_AGE) {
    throw new FormSubmissionError(t("forms.under-age") as string, response.field);
  } else if (response.status == Status.BLOCKED_DOMAIN) {
    throw new FormSubmissionError(t("user.email-domain-blocked") as string, response.field);
  } else if (response.status == Status.INVALID_CHARACTER) {
    throw new FormSubmissionError(t("user.email-invalid-character") as string, response.field);
  } else if (response.status == Status.BLOCKED_IP) {
    throw new FormSubmissionError(t("user.invalid-registration-blockedip") as string, response.field);
  } else if (response.status == Status.BLOCKED_COUNTRY) {
    throw new FormSubmissionError(t("user.invalid-registration-blockedcountry") as string, response.field);
  } else if (response.status == Status.PHONE_INVALID_FORMAT) {
    throw new FormSubmissionError(t("forms.invalid-phone-number") as string, response.field);
  } else if (response.status == Status.DENIED) {
    throw new FormSubmissionError(t("forms.denied") as string, response.field);
  } else if (response.status === Status.INVALID_DATA && response.passwordViolation) {
    throw new FormSubmissionError(
      passwordViolationMessage(response.passwordViolation) ??
        t("user.invalid-registration-details", undefined, "Invalid registration details, check all the fields and make sure everything looks ok"),
      response.field,
    );
  } else {
    throw new FormSubmissionError(t("user.invalid-registration-details") as string, response.field);
  }
  return response;
};

export const loginWithSso = (request: SSOLoginRequest, rawQuery: string) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    dispatch(clearLoginErrorMessage());
    // const appContext = getAppContext(getState());// commented, not needed

    let captchaToken;
    if (isReCaptchaActionEnabled(ReCaptchaAction.login, getState().settings.settings)) {
      try {
        captchaToken = await executeCaptcha(ReCaptchaAction.login, getState().settings.settings?.reCaptchaSettings?.siteKey);
      } catch (_e: unknown) {
        throw new Error("Invalid login");
      }
    }

    const appMode = getState().user.appMode;
    const pendingPromoCode = getState().user.pendingPromoCode;
    const device = deviceDetect(window.navigator.userAgent ? window.navigator.userAgent : "");

    //get fingerprint and add it to amplitude login request;
    let fpID = "";
    const isFingerprintPro = getContainer().getSettingsService().getSettingsData()?.fingerprintEnabled;

    try {
      fpID = (await window.fingerprint.get()).visitorId; // NS-1719: Investigate why window.fingerprint is undefined
    } catch (_e: unknown) {
      // Failed to get fingerprint id
    }

    const userService: UserService = getContainer().getUserService();
    try {
      const updatedReq = request;
      // updatedReq.homescreen = homescreen;
      updatedReq.appMode = appMode;
      updatedReq.device = device.os || device.osName || undefined;
      updatedReq.deviceId = fpID;

      // NS-2059: carry the promo code typed into the registration form onto the SSO
      // login request so the referring affiliate keeps attribution on the social path.
      const ssoRequest: SSOLoginRequest = pendingPromoCode ? { ...updatedReq, promoCode: pendingPromoCode } : updatedReq;

      // if (updatedReq.email && updatedReq.email?.trim().length > 0) {
      //   updatedReq.verification = LoginVerification.EMAIL;
      // } else {
      //   updatedReq.verification = LoginVerification.PHONE;
      // }

      const loginResult = await userService.loginWithSso(ssoRequest, rawQuery, captchaToken);
      // A response without the login envelope is not a usable session — fail loudly (into the catch
      // below) rather than fabricate a logged-in state from an empty profile.
      if (!loginResult.user) {
        throw new Error("SSO login response missing user envelope");
      }
      const response: UserInfo = loginResult.user;

      if (response.userUid) {
        localStorage.setItem("userId", response.userUid);
        if (isFingerprintPro) {
          try {
            window.fingerprintPro.get({ tag: { uid: response.userUid } });
          } catch (_e: unknown) {
            // Failed to get fingerprintpro
          }
        }
      }

      // NS-1720: MFA not yet supported for SSO login — SsoLoginRequest lacks email/phoneNumber fields
      /*if ((request.email || request.phoneNumber) && request.password && response.responseStatus == LoginResponseStatus.MULTI_FACTOR_AUTH_REQUIRED) {
        if (Object.keys(MultiFactorAuthProvider).some((k) => k == response.errorMessage)) {
          dispatch(mfaRequired(response.errorMessage as MultiFactorAuthProvider, request.email, request.password));
        } else {
          dispatch(mfaFailed());
        }
      } else if ((request.email || request.phoneNumber) && request.password && response.responseStatus == LoginResponseStatus.MULTI_FACTOR_AUTH_FAILED) {
        dispatch(mfaFailed());
      } else*/ if (response.responseStatus == LoginResponseStatus.ACCEPT_TERMS_REQUIRED) {
        const versionToAccept = response.responseContext ?? "";
        dispatch(termsAcceptRequired(versionToAccept, updatedReq));
      } else if (response.responseStatus === LoginResponseStatus.MANUAL_APPROVAL_REQUIRED) {
        dispatch(manualApprovalRequired());
      } else if (response.responseStatus === LoginResponseStatus.VERIFICATION_REQUIRED) {
        // Handle verification requirement - this can occur with loggedIn = null or false
        // Store tokens and check push notifications even for verification (user is partially authenticated)
        const settings = getState().settings.settings;
        const loginsRequired = settings && settings.loginsRequiredForPushPrompt != undefined ? settings.loginsRequiredForPushPrompt : null;
        const pushEnabled = !!(settings && settings.pushNotificationsEnabled);
        const noOfLoggins = response.userSettings && response.userSettings["noOfLogin"];
        const optOutPushPrompt = response.userSettings && response.userSettings["optOutPushPrompt"];

        if (pushEnabled && noOfLoggins != null && loginsRequired != null && optOutPushPrompt == null) {
          if (Number(noOfLoggins) + 1 >= Number(loginsRequired)) {
            try {
              //Check if already subscribed
              if (navigator && navigator.serviceWorker && navigator.serviceWorker.controller) {
                await navigator.serviceWorker.ready.then((swRegistration: ServiceWorkerRegistration) => {
                  if (swRegistration) {
                    swRegistration.pushManager.getSubscription().then((res) => {
                      if (res == null) {
                        swRegistration.pushManager.permissionState({ userVisibleOnly: true }).then((res) => {
                          if (res == "prompt") {
                            //browser is set to prompt for subscription means that the user has not yet subscribed.
                            dispatch(showPushPrompt(true));
                          }
                        });
                      }
                    });
                  }
                });
              }
            } catch (_e: unknown) {
              // Failed to check if user is subscribed
            }
          }
        }

        storeLoginToken(response);

        // Handle verification
        let newDevice = false;
        if (response.emailVerified === true && response.verificationChannel == LoginVerification.EMAIL) {
          newDevice = true;
        } else if (response.phoneNumberVerified === true && response.verificationChannel == LoginVerification.PHONE) {
          newDevice = true;
        }

        // Create ManualLoginRequest from response data since SSOLoginRequest doesn't have email/phoneNumber/verification
        const verificationRequest: ManualLoginRequest = {
          ...updatedReq,
          email: response.email,
          phoneNumber: response.phoneNumber,
          verification: response.verificationChannel ?? LoginVerification.EMAIL,
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dispatch(requestVerifyEmail(verificationRequest, newDevice) as any);
      } else if (response.loggedIn === false) {
        // Throw SsoLoginError with the response status for SSO-specific handling
        // This handles all other failure cases where loggedIn is explicitly false
        const responseStatus = response.responseStatus || LoginResponseStatus.AUTHENTICATION_FAILED;
        // Ensure status is eligible for SSO error handling, or use AUTHENTICATION_FAILED as fallback
        const eligibleStatus = evaluateSsoResponseStatus(responseStatus) ? responseStatus : LoginResponseStatus.AUTHENTICATION_FAILED;
        // Use getSsoErrorMessage to get i18n-translated message instead of hardcoding
        const errorMessage = getSsoErrorMessage(eligibleStatus, response.errorMessage);

        throw new SsoLoginError(
          errorMessage,
          eligibleStatus,
          response.errorMessage, // Keep original server message for reference
          response.responseContext,
        );
      } else {
        // Successful login path (loggedIn = true or null, and no special status)
        const settings = getState().settings.settings;
        const loginsRequired = settings && settings.loginsRequiredForPushPrompt != undefined ? settings.loginsRequiredForPushPrompt : null;
        const pushEnabled = !!(settings && settings.pushNotificationsEnabled);
        const noOfLoggins = response.userSettings && response.userSettings["noOfLogin"];
        const optOutPushPrompt = response.userSettings && response.userSettings["optOutPushPrompt"];

        if (pushEnabled && noOfLoggins != null && loginsRequired != null && optOutPushPrompt == null) {
          if (Number(noOfLoggins) + 1 >= Number(loginsRequired)) {
            try {
              //Check if already subscribed
              if (navigator && navigator.serviceWorker && navigator.serviceWorker.controller) {
                await navigator.serviceWorker.ready.then((swRegistration: ServiceWorkerRegistration) => {
                  if (swRegistration) {
                    swRegistration.pushManager.getSubscription().then((res) => {
                      if (res == null) {
                        swRegistration.pushManager.permissionState({ userVisibleOnly: true }).then((res) => {
                          if (res == "prompt") {
                            //browser is set to prompt for subscription means that the user has not yet subscribed.
                            dispatch(showPushPrompt(true));
                          }
                        });
                      }
                    });
                  }
                });
              }
            } catch (_e: unknown) {
              // Failed to check if user is subscribed
            }
          }
        }

        storeLoginToken(response);

        // Handle KYC requirements or proceed with successful login
        if (isRegistrationKycPending(response.kycFunctions, response.kycStatus)) {
          dispatch(setUserKycFunctions(response.kycFunctions ?? []));
          dispatch(setUserKycStatus(response.kycStatus));
          // dispatch(setManualLoginRequest(updatedReq)); // NS-1721: Determine if this dispatch is needed in the KYC-gated login path
          dispatch(setUserUid(response.userUid));
        } else {
          //proceed with login
          // Clone response instead of mutating to treat DTO as immutable
          const loginResponseData = { ...response, loggedIn: true };
          getContainer().getJwtStore().applyLoginToken(loginResult.accessToken);
          dispatch(loginResponse(loginResponseData));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(fetchUserInfo(true) as any);
        }
      }
    } catch (e: unknown) {
      const error = e as { message?: string; response?: { data?: string } };

      // If it's already an SsoLoginError, re-throw it
      if (e instanceof SsoLoginError) {
        throw e;
      }

      dispatch(loginError(LoginError.INVALID_USER_OR_PASSWORD));

      // For SSO flow, throw SsoLoginError instead of SubmissionError
      if (error.message === "Request failed with status code 429") {
        throw new SsoLoginError(t("forms.verifyEmail.errorCode429"), LoginResponseStatus.AUTHENTICATION_FAILED);
      } else if (error.message === "Request failed with status code 500") {
        throw new SsoLoginError(t("forms.verifyEmail.errorCode500"), LoginResponseStatus.AUTHENTICATION_FAILED);
      } else if (error.response && error.response.data === "invalid captcha") {
        throw new SsoLoginError(t("user.invalid-recapcha"), LoginResponseStatus.AUTHENTICATION_FAILED);
      } else {
        // Use getSsoErrorMessage instead of hardcoded string for i18n support
        const errorMessage = getSsoErrorMessage(LoginResponseStatus.AUTHENTICATION_FAILED, error.message);
        throw new SsoLoginError(errorMessage, LoginResponseStatus.AUTHENTICATION_FAILED);
      }
    } finally {
      // NS-2059: clear the carried promo code whether the login succeeded or failed
      // so a stale code can never be replayed on a later, unrelated SSO attempt.
      dispatch(setPendingPromoCode(null));
    }
  };
};

const tokenRejectionMessageKey = (response?: UserInfo): string => {
  const status = response?.responseStatus;
  const statusKey = status && evaluateSsoResponseStatus(status) ? SSO_STATUS_TRANSLATION_MAP[status] : "";
  return statusKey || response?.errorMessage || BAD_TOKEN_MESSAGE_KEY;
};

export const tokenLogin = (request: TokenLoginRequest) => {
  return async (dispatch: AppDispatch, getState: () => AppState): Promise<void> => {
    const appMode = getState().user.appMode;
    const device = deviceDetect(window.navigator.userAgent ? window.navigator.userAgent : "");
    const userService: UserService = getContainer().getUserService();
    //get fingerprint and add it to amplitude login request;
    let fpID = "";
    try {
      fpID = (await window.fingerprint.get()).visitorId;
    } catch (_e: unknown) {
      // Failed to get fingerprint id
    }
    const enrichedRequest: TokenLoginRequest = { ...request, appMode, device: device.os || device.osName || undefined, deviceId: fpID };

    const alreadyAuthenticated = (): boolean => !!getState().user.user?.loggedIn;
    // The stored token may still be valid, so it is kept for a retry on the next launch.
    const failWithoutRejection = (): void => {
      if (!alreadyAuthenticated()) {
        dispatch(loginError(LoginError.INVALID_TOKEN, SERVICE_UNAVAILABLE_MESSAGE_KEY));
      }
    };

    let loginResult: LoginResponse;
    try {
      loginResult = await userService.loginWithToken(enrichedRequest);
    } catch {
      // The backend rejects a bad token with HTTP 200 + loggedIn=false, so a throw is a network failure or an
      // error status rather than a rejection of the token.
      failWithoutRejection();
      return;
    }

    const response = loginResult.user;
    if (!response || response.loggedIn === false) {
      clearStoredLoginToken();
      // The boot session restore runs in parallel and may already have authenticated the player; a dead
      // remember-me token then only stops future auto-logins and must not knock the live session into an error.
      if (!alreadyAuthenticated()) {
        dispatch(loginError(LoginError.INVALID_TOKEN, tokenRejectionMessageKey(response)));
      }
    } else {
      try {
        response.loggedIn = true;
        getContainer().getJwtStore().applyLoginToken(loginResult.accessToken);
        dispatch(loginResponse(response));
        if (response.responseStatus === LoginResponseStatus.VERIFICATION_REQUIRED) {
          dispatch(requestVerifyEmail(enrichedRequest));
        } else {
          dispatch(fetchUserInfo(true));
        }
      } catch (error: unknown) {
        // The server accepted the token, so a failure here is ours; /app must not stay on "Signing in…".
        console.error("Handling an accepted token login failed", error);
        if (!alreadyAuthenticated()) {
          // The player is sent back to the login form, so the JWT must not outlive it.
          getContainer().getJwtStore().setJwt(undefined);
        }
        failWithoutRejection();
      }
    }
  };
};

export const login = (request: ManualLoginRequest) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    // A new attempt supersedes the remember-me failure reason, whichever step this login ends on.
    dispatch(clearLoginErrorMessage());
    const appContext = getAppContext(getState());

    let captchaToken;
    if (isReCaptchaActionEnabled(ReCaptchaAction.login, getState().settings.settings)) {
      try {
        captchaToken = await executeCaptcha(ReCaptchaAction.login, getState().settings.settings?.reCaptchaSettings?.siteKey);
      } catch (_e: unknown) {
        throw new Error("Invalid login");
      }
    }

    const appMode = getState().user.appMode;
    const device = deviceDetect(window.navigator.userAgent ? window.navigator.userAgent : "");

    //get fingerprint and add it to amplitude login request;
    let fpID = "";
    const isFingerprintPro = getContainer().getSettingsService().getSettingsData()?.fingerprintEnabled;
    try {
      fpID = (await window.fingerprint.get()).visitorId;
    } catch (_e: unknown) {
      // Failed to get fingerprint id
    }

    const userService: UserService = getContainer().getUserService();
    try {
      const updatedReq = request;
      // updatedReq.homescreen = homescreen;
      updatedReq.appMode = appMode;
      updatedReq.device = device.os || device.osName || undefined;
      updatedReq.deviceId = fpID;

      if (updatedReq.email && updatedReq.email?.trim().length > 0) {
        updatedReq.verification = LoginVerification.EMAIL;
      } else {
        updatedReq.verification = LoginVerification.PHONE;
      }

      const loginResult = await userService.login(updatedReq, captchaToken, appContext);
      // A response without the login envelope is not a usable session — fail loudly (into the catch
      // below) rather than fabricate a logged-in state from an empty profile.
      if (!loginResult.user) {
        throw new Error("login response missing user envelope");
      }
      const response: UserInfo = loginResult.user;

      if (response.userUid) {
        localStorage.setItem("userId", response.userUid);
        if (isFingerprintPro) {
          try {
            window.fingerprintPro.get({ tag: { uid: response.userUid } });
          } catch (_e: unknown) {
            // Failed to get fingerprintpro
          }
        }
      }

      if ((request.email || request.phoneNumber) && request.password && response.responseStatus == LoginResponseStatus.MULTI_FACTOR_AUTH_REQUIRED) {
        if (Object.keys(MultiFactorAuthProvider).some((k) => k == response.errorMessage)) {
          dispatch(mfaRequired(response.errorMessage as MultiFactorAuthProvider, request.email, request.password));
        } else {
          dispatch(mfaFailed());
        }
      } else if ((request.email || request.phoneNumber) && request.password && response.responseStatus == LoginResponseStatus.MULTI_FACTOR_AUTH_FAILED) {
        dispatch(mfaFailed());
      } else if (response.responseStatus == LoginResponseStatus.ACCEPT_TERMS_REQUIRED) {
        const versionToAccept = response.responseContext ?? "";
        dispatch(termsAcceptRequired(versionToAccept, updatedReq));
      } else if (response.responseStatus === LoginResponseStatus.MANUAL_APPROVAL_REQUIRED) {
        dispatch(manualApprovalRequired());
      } else if (response.loggedIn === false) {
        throw new Error(response.errorMessage);
      } else {
        const settings = getState().settings.settings;
        const loginsRequired = settings && settings.loginsRequiredForPushPrompt != undefined ? settings.loginsRequiredForPushPrompt : null;
        const pushEnabled = !!(settings && settings.pushNotificationsEnabled);
        const noOfLoggins = response.userSettings && response.userSettings["noOfLogin"];
        const optOutPushPrompt = response.userSettings && response.userSettings["optOutPushPrompt"];

        if (pushEnabled && noOfLoggins != null && loginsRequired != null && optOutPushPrompt == null) {
          if (Number(noOfLoggins) + 1 >= Number(loginsRequired)) {
            try {
              //Check if already subscribed
              if (navigator && navigator.serviceWorker && navigator.serviceWorker.controller) {
                await navigator.serviceWorker.ready.then((swRegistration: ServiceWorkerRegistration) => {
                  if (swRegistration) {
                    swRegistration.pushManager.getSubscription().then((res) => {
                      if (res == null) {
                        swRegistration.pushManager.permissionState({ userVisibleOnly: true }).then((res) => {
                          if (res == "prompt") {
                            //browser is set to prompt for subscription means that the user has not yet subscribed.
                            dispatch(showPushPrompt(true));
                          }
                        });
                      }
                    });
                  }
                });
              }
            } catch (_e: unknown) {
              // Failed to check if user is subscribed
            }
          }
        }
        storeLoginToken(response);

        if (response.responseStatus === LoginResponseStatus.VERIFICATION_REQUIRED) {
          let newDevice = false;
          if (response.emailVerified === true && response.verificationChannel == LoginVerification.EMAIL) {
            newDevice = true;
          } else if (response.phoneNumberVerified === true && response.verificationChannel == LoginVerification.PHONE) {
            newDevice = true;
          }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(requestVerifyEmail(request, newDevice) as any);
        } else if (isRegistrationKycPending(response.kycFunctions, response.kycStatus)) {
          dispatch(setUserKycFunctions(response.kycFunctions ?? []));
          dispatch(setUserKycStatus(response.kycStatus));
          dispatch(setManualLoginRequest(updatedReq));
          dispatch(setUserUid(response.userUid));
        } else {
          //proceed with login
          // Clone response instead of mutating to treat DTO as immutable
          const loginResponseData = { ...response, loggedIn: true };
          getContainer().getJwtStore().applyLoginToken(loginResult.accessToken);
          dispatch(loginResponse(loginResponseData));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(fetchUserInfo(true) as any);
        }
      }
    } catch (e: unknown) {
      const error = e as { message?: string; response?: { data?: string } };
      dispatch(loginError(LoginError.INVALID_USER_OR_PASSWORD));
      if (error.message === "Request failed with status code 429") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode429"));
      }
      if (error.message === "Request failed with status code 500") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode500"));
      } else if (error.response && error.response.data === "invalid captcha") {
        throw new FormSubmissionError(t("user.invalid-recapcha"));
      } else {
        throw new FormSubmissionError(error.message ?? "");
      }
    }
  };
};
export const manualApprovalRequired = () => {
  return { type: UserActionTypes.MANUAL_APPROVAL_REQUIRED };
};
export const clearManualApprovalRequired = () => {
  return { type: UserActionTypes.CLEAR_MANUAL_APPROVAL };
};
export const requestVerifyEmail = (request: ManualLoginRequest, newDevice?: boolean) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    const userService: UserService = getContainer().getUserService();

    let captchaToken: string | undefined;

    if (isReCaptchaActionEnabled(ReCaptchaAction.requestPrincipalVerification, getState().settings.settings)) {
      try {
        captchaToken = await executeCaptcha(ReCaptchaAction.requestPrincipalVerification, getState().settings.settings?.reCaptchaSettings?.siteKey);
      } catch (_e: unknown) {
        throw new FormSubmissionError(t("user.invalid-recapcha") as string);
      }
    }

    try {
      dispatch({ type: UserActionTypes.VERIFY_EMAIL_REQUEST, newDevice: newDevice });
      const principal = request.verification == LoginVerification.EMAIL ? request.email : request.phoneNumber;
      await userService.requestVerificationPrincipal(principal ?? "", request.verification ?? LoginVerification.EMAIL, captchaToken);
      dispatch({ type: UserActionTypes.VERIFY_EMAIL_RESPONSE, request: request });
    } catch (e: unknown) {
      const error = e as { message?: string };
      dispatch({ type: UserActionTypes.VERIFY_EMAIL_ERROR, error: Error });

      if (error.message === "Request failed with status code 429") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode429"));
      } else {
        throw new FormSubmissionError(error.message ?? "");
      }
    }
  };
};

export const verifyChannelCode = (manualLoginRequest: ManualLoginRequest, userUid?: string, code?: string) => {
  return async (dispatch: Dispatch): Promise<void> => {
    const userService: UserService = getContainer().getUserService();
    try {
      dispatch({ type: UserActionTypes.VERIFY_CHANNEL_CODE_REQUEST });

      await userService.verifyChannelCode(userUid != undefined ? userUid : "-1", code != undefined ? code : "0");

      dispatch({ type: UserActionTypes.VERIFY_CHANNEL_CODE_RESPONSE });
      const loginResponse = await login(manualLoginRequest);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(loginResponse as any);
    } catch (e: unknown) {
      const error = e as { message?: string };
      dispatch({ type: UserActionTypes.VERIFY_CHANNEL_CODE_ERROR, error: Error });

      if (error.message === "Request failed with status code 406") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode406"));
      } else if (error.message === "Request failed with status code 500") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode500"));
      } else if (error.message === "Request failed with status code 429") {
        throw new FormSubmissionError(t("forms.verifyEmail.errorCode429"));
      }
      throw new FormSubmissionError(error.message ?? "");
    }
  };
};

export const resetPassword = (requst: ResetPasswordRequest) => {
  return async (dispatch: Dispatch): Promise<void> => {
    dispatch({ type: UserActionTypes.RESET_PASSWORD_REQUEST, request: requst });
    const userService: UserService = getContainer().getUserService();
    try {
      const response = await userService.resetPassword(requst);
      dispatch({ type: UserActionTypes.RESET_PASSWORD_RESPONSE, response: response, channel: "email" });
    } catch (caught: unknown) {
      const error = caught as { response?: { status?: number; data?: { code?: PasswordViolation } } };
      const status = error.response?.status;
      let msg;

      switch (status) {
        case 403:
          msg = t("forms.resetPassword.errorBadCode");
          break;
        case 406:
          msg = t("forms.resetPassword.errorExpiredCode");
          break;
        case 422:
          // The policy branch carries a machine-readable code; fall back to the generic message when
          // the body is unexpectedly shapeless so the user is never left without an explanation.
          msg = passwordViolationMessage(error.response?.data?.code) ?? t("forms.resetPassword.error");
          break;
        default:
          msg = t("forms.resetPassword.error");
      }

      dispatch({ type: UserActionTypes.RESET_PASSWORD_ERROR, error: Error });
      throw new FormSubmissionError(msg);
    }
  };
};

export const setShowBalance = (show: boolean) => {
  return (dispatch: Dispatch) => {
    dispatch({ type: UserActionTypes.SET_SHOW_BALANCE, show: show });
    // Whenever the balance is hidden, we slow down the balance update as its not relevant.
    if (show) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(setBalanceUpdateFrequency(defaultBalanceUpdateFrequency) as any);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(setBalanceUpdateFrequency(BalanceUpdateFrequency.SLOW) as any);
    }
  };
};

export const setActiveCurrency = (currency: string): UserAction => {
  try {
    localStorage.setItem(LAST_SELECTED_CURRENCY_KEY, currency);
  } catch (_e) {
    // Unable to write to local storage
  }
  return { type: UserActionTypes.SET_ACTIVE_CURRENCY, activeCurrency: currency };
};

export const resetVerifyProcess = (): UserAction => ({ type: UserActionTypes.VERIFY_RESET });

export const fetchUserLevelView = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: UserActionTypes.LEVEL_VIEW_REQUEST });
    try {
      const userService: UserService = getContainer().getUserService();
      const value: UserLevelView = await userService.fetchUserLevelView();
      dispatch({ type: UserActionTypes.LEVEL_VIEW_RESPONSE, response: value });
    } catch (_e: unknown) {
      // Failed to fetch UserLevelView
    }
  };
};

export const getUpComingCashbackForUser = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: UserActionTypes.CASHBACK_REQUEST });
    try {
      const userService: UserService = getContainer().getUserService();
      const response: NextUpcomingCashback[] = await userService.getNextUpcomingCashbackForUser();
      dispatch({ type: UserActionTypes.CASHBACK_RESPONSE, response: response });
    } catch (_error: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch({ type: UserActionTypes.CASHBACK_ERROR, error: "failed to fetch user cashback" as any });
    }
  };
};

export const getUpComingCashbackForPublic = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: UserActionTypes.CASHBACK_REQUEST });
    try {
      const userService: UserService = getContainer().getUserService();
      const response: NextUpcomingCashback[] = await userService.getNextUpcomingCashbackForPublic();
      dispatch({ type: UserActionTypes.CASHBACK_RESPONSE, response: response });
    } catch (_error: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch({ type: UserActionTypes.CASHBACK_ERROR, error: "failed to fetch user cashback" as any });
    }
  };
};

export const getUserReferrals = () => {
  return async (dispatch: Dispatch) => {
    const userService: UserService = getContainer().getUserService();
    try {
      const response = await userService.getReferrals();
      dispatch({ type: UserActionTypes.GET_USER_REFERRALS_RESPONSE, response: response });
    } catch (_error: unknown) {
      dispatch({ type: UserActionTypes.GET_USER_REFERRALS_ERROR, error: "failed to fetch user referrals" });
    }
  };
};

export const getUserInvitationsMaxLimit = () => {
  return async (dispatch: Dispatch) => {
    const userService: UserService = getContainer().getUserService();

    try {
      const response = await userService.getInvitationsMaxLimit();
      dispatch({ type: UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_RESPONSE, response: response });
    } catch (_error: unknown) {
      dispatch({ type: UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_ERROR, error: "failed to fetch user invitations max limit" });
    }
  };
};

export const setUserKycStatus = (kycStatus: KycStatus | undefined): UserAction => {
  return { type: UserActionTypes.SET_USER_KYC_STATUS, kycStatus: kycStatus };
};

export const setUserKycFunctions = (kycFunctions: KycFunctionType[]) => {
  return { type: UserActionTypes.SET_USER_KYC_FUNCTIONS, kycFunctions };
};

export const setManualLoginRequest = (manualLoginRequest: ManualLoginRequest) => {
  return { type: UserActionTypes.SET_MANUAL_LOGIN_REQUEST, manualLoginRequest: manualLoginRequest };
};

export const setUserUid = (userUid?: string) => {
  return { type: UserActionTypes.SET_USER_UID, userUid: userUid };
};
