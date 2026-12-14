import {
  AccountBalance,
  AppMode,
  BonusOffer,
  Currency,
  DetailedInvitation,
  InvitationMaxLimit,
  KycStatus,
  LoginResponseStatus,
  ManualLoginRequest,
  MultiFactorAuthProvider,
  NextUpcomingCashback,
  RegistrationRequest,
  RegistrationResponse,
  UserBonusView,
  UserInfo,
  UserLevelView,
  UserMessage,
} from "../http/protocol";
import { LoginStatus, RequestCashbackStatus, ResetPasswordStatus, VerifyPrincipalStatus } from "../http/Types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { DepositActions, DepositActionType } from "../payments/DepositActions";
import { addToast } from "../toasts/toasts";
import { UserAction, UserActionTypes } from "./UserActions";
import { ResetPasswordChannel } from "./UserService";

export enum LoginError {
  INVALID_USER_OR_PASSWORD,
  USER_BLOCKED,
  TOO_MANY_LOGIN_ATTEMPTS,
  FB_EMAIL_ALREADY_EXIST,
  INVALID_TOKEN,
}
export enum FacebookStatus {
  NONE,
  IN_PROGRESS,
}

export enum LoginType {
  EMAIL,
  FACEBOOK,
  TOKEN,
  PHONE,
}
export interface MFAState {
  username: string;
  password: string;
  provider: MultiFactorAuthProvider;
}
// Temp for bet88 Audit metamap
export type TempMetamap = { user: RegistrationRequest };

export interface UserState {
  status?: LoginStatus;
  facebookStatus?: FacebookStatus;
  loginError?: LoginError;
  loginErrorMessageKey?: string;
  user?: UserInfo;
  displayLogin?: boolean;
  displayMenuMobile?: boolean;
  displayBalanceDropdown?: boolean;
  initialBalanceFetched?: boolean;
  balances: AccountBalance[];
  cashbacks?: NextUpcomingCashback[];
  requestCachbackStatus?: RequestCashbackStatus;
  cashbacksError?: Error | string;
  balanceError?: Error;
  registration?: RegistrationResponse;
  resetPasswordStatus?: ResetPasswordStatus;
  resetPasswordChannel?: ResetPasswordChannel;
  resetPasswordAddress?: string;
  verifyEmailStatus?: VerifyPrincipalStatus;
  manualLoginRequest?: ManualLoginRequest;
  activeCurrency?: string;
  showBalance?: boolean;
  metamapStatus: KycStatus;
  appMode?: AppMode;
  pendingPromoCode?: string | null;
  showPushPrompt?: boolean;
  showAppInstallGuide?: boolean;
  bonusOffers?: BonusOffer[];
  activeBonuses?: UserBonusView[];
  mfa?: MFAState;
  userInfoLoaded?: boolean;
  // True while a GET /user/details is in flight; /app waits on it before deciding the player needs the login modal.
  userInfoPending?: boolean;
  // True only after an interactive login (LOGIN_RESPONSE → LOGGED_IN); never set by boot-time
  // session restore (USER_INFO_RESPONSE). LoginRedirect consumes and clears it so the post-login
  // redirect fires only on a real login, not on a browser refresh. See NS-2009.
  loginRedirectPending?: boolean;
  userLevelView?: UserLevelView;
  versionToAccept?: string;
  newDevice?: boolean;
  balanceErrorCount: number;
  balanceUpdating?: boolean;
  modal: { verification: boolean; newUser: boolean };
  temp?: TempMetamap; // bet88 audit
  toasts?: UserMessage[];
  referrals?: DetailedInvitation;
  invitationsMaxLimit?: InvitationMaxLimit;
  referralsError?: string;
  invitationsMaxLimitError?: string;
}

export const LAST_SELECTED_CURRENCY_KEY = "lastSelectedCurrency";
export const getStorageCurrency = () => {
  try {
    return localStorage.getItem(LAST_SELECTED_CURRENCY_KEY);
  } catch (e) {
    // Unable to read from localStorage
    return null;
  }
};
export const getActiveCurrency = (state: UserState, balances: AccountBalance[]): string | undefined => {
  //if currency is defined in state we assume it is already correct
  if (state.activeCurrency) {
    return state.activeCurrency;
  }

  // Resolve against the currencies the user actually holds a balance in. These codes are
  // present on the balance response itself, so resolution does NOT depend on the settings
  // load having completed. On a hard refresh the balance response can arrive before
  // settings; relying on the settings currency list here is what made resolution fall
  // through to the first settings currency (the USDT flash — NS-1906).
  const balanceCodes = (balances ?? [])
    .map((accountBalance) => accountBalance.balance?.currencyCode)
    .filter((code): code is string => typeof code === "string");

  if (balanceCodes.length === 0) {
    return undefined;
  }

  // Precedence: a genuine manual selection wins, then the account's preferred currency,
  // then a sensible default. None of these branches persist their result — only an explicit
  // user selection (the setActiveCurrency action) writes lastSelectedCurrency — so an
  // auto-chosen default can never masquerade as a manual choice on the next refresh (NS-1906).
  const lastSelected = getStorageCurrency();
  if (lastSelected && balanceCodes.includes(lastSelected)) {
    return lastSelected;
  }

  const preferred = state.user?.attributes?.["preferredCurrency"];
  if (preferred && balanceCodes.includes(preferred)) {
    return preferred;
  }

  // Default: the first visible settings currency the user holds (when settings are loaded),
  // otherwise the first held currency. Settings only refine the ordering here — they are
  // never required for resolution, so a not-yet-loaded settings list cannot block the default.
  const visibleHeldCodes = getContainer()
    .getSettingsService()
    .getSettingsData()
    ?.currencies?.filter(
      (currency): currency is Currency & { code: string } => Boolean(currency.visible) && currency.code !== undefined && balanceCodes.includes(currency.code),
    )
    .map((currency) => currency.code);

  return visibleHeldCodes && visibleHeldCodes.length > 0 ? visibleHeldCodes[0] : balanceCodes[0];
};

const updateCurrencies = (currencies: AccountBalance[], currentCurrencies: AccountBalance[]): AccountBalance[] => {
  if (!currencies || currencies.length < 1) return currentCurrencies;

  // The balance poll re-delivers identical balances frequently; consumers re-render on
  // reference inequality, so keep the array reference stable when nothing changed and
  // build a new array immutably rather than mutating the shared entries.
  let changed = false;
  const next = [...currentCurrencies];

  for (const currency of currencies) {
    const index = next.findIndex((c) => c.balance?.currencyCode === currency.balance?.currencyCode);
    if (index === -1) {
      next.push(currency);
      changed = true;
    } else if (next[index].balance?.amount !== currency.balance?.amount || next[index].reservedBonus?.amount !== currency.reservedBonus?.amount) {
      next[index] = { ...next[index], balance: currency.balance, reservedBonus: currency.reservedBonus };
      changed = true;
    }
  }

  return changed ? next : currentCurrencies;
};

export const initialState: UserState = {
  newDevice: false,
  initialBalanceFetched: false,
  status: LoginStatus.INITIAL_NOT_AUTHENTICATED,
  displayLogin: false,
  displayMenuMobile: false,
  displayBalanceDropdown: false,
  showBalance: true,
  facebookStatus: FacebookStatus.NONE,
  metamapStatus: KycStatus.NOT_STARTED,
  appMode: AppMode.NONE,
  pendingPromoCode: null,
  showPushPrompt: false,
  showAppInstallGuide: false,
  userLevelView: {},
  balanceErrorCount: 0,
  balanceUpdating: false,
  modal: { verification: false, newUser: false },
  balances: [],
  cashbacks: [],
  toasts: [],
};

export function userReducer(state: UserState = initialState, action: UserAction | DepositActions): UserState {
  switch (action.type) {
    case UserActionTypes.SHOW_LOGIN:
      return { ...state, displayLogin: action.show };
    case UserActionTypes.SHOW_MENU_MOBILE:
      return { ...state, displayMenuMobile: action.show };
    case UserActionTypes.SHOW_BALANCE_DROPDOWN:
      return { ...state, displayBalanceDropdown: action.show };
    case UserActionTypes.LOGIN_REQUEST:
      return { ...state, status: LoginStatus.IN_PROGRESS };
    case UserActionTypes.MFA_VERIFICATION:
      return {
        ...state,
        status: LoginStatus.MFA_VERIFICATION_REQUIRED,
        mfa: { provider: action.provider, username: action.username, password: action.password },
      };
    case UserActionTypes.MFA_VERIFICATION_ERROR:
      return { ...state, status: LoginStatus.MFA_VERIFICATION_ERROR };
    case UserActionTypes.MFA_RESET:
      return { ...state, status: LoginStatus.INITIAL_NOT_AUTHENTICATED, mfa: undefined };
    case UserActionTypes.MANUAL_APPROVAL_REQUIRED:
      return { ...state, status: LoginStatus.MANUAL_APPROVAL_REQUIRED };
    case UserActionTypes.CLEAR_MANUAL_APPROVAL:
      return { ...state, status: LoginStatus.INITIAL_NOT_AUTHENTICATED };
    case UserActionTypes.LOGIN_RESPONSE: {
      let loginStatus = LoginStatus.LOGGED_IN;
      let modal = state.modal;
      if (action.response.responseStatus === LoginResponseStatus.VERIFICATION_REQUIRED) {
        loginStatus = LoginStatus.VERIFICATION_REQUIRED;
      } else {
        // Only the response that created an SSO account carries newUser; the follow-up user-info fetch
        // overwrites `user`, so the signal is kept here where the onboarding modals can read it.
        modal = { verification: false, newUser: !!action.response.newUser };
      }
      return {
        ...state,
        status: loginStatus,
        user: action.response,
        loginErrorMessageKey: undefined,
        displayLogin: false,
        modal: modal,
        facebookStatus: FacebookStatus.NONE,
        mfa: undefined,
        manualLoginRequest: undefined,
        versionToAccept: undefined,
        loginRedirectPending: action.triggersLoginRedirect && loginStatus === LoginStatus.LOGGED_IN,
        balanceError: undefined,
        balanceErrorCount: 0,
      };
    }
    case UserActionTypes.CLEAR_LOGIN_ERROR_MESSAGE:
      return { ...state, loginErrorMessageKey: undefined };
    case UserActionTypes.CLEAR_LOGIN_REDIRECT:
      return { ...state, loginRedirectPending: false };
    case UserActionTypes.LOGIN_ERROR:
      return {
        ...state,
        status: LoginStatus.LOGIN_ERROR,
        loginError: action.error,
        loginErrorMessageKey: action.messageKey,
        facebookStatus: FacebookStatus.NONE,
      };
    case UserActionTypes.LOGOUT:
      return {
        ...state,
        status: LoginStatus.LOGGED_OUT,
        loginErrorMessageKey: undefined,
        newDevice: false,
        balances: [],
        initialBalanceFetched: false,
        loginRedirectPending: false,
        user: { loggedIn: false },
        modal: { verification: false, newUser: false },
        registration: undefined,
        verifyEmailStatus: VerifyPrincipalStatus.NOT_USED,
        metamapStatus: KycStatus.NOT_STARTED,
        activeCurrency: undefined,
        displayMenuMobile: false,
        balanceErrorCount: 0,
        balanceError: undefined,
      };
    case UserActionTypes.BALANCE_REQUEST:
      return { ...state, balanceUpdating: true };
    case UserActionTypes.BALANCE_RESPONSE: {
      try {
        const updatedActiveBonuses = action.response.activeBonuses;

        if (state.activeBonuses && state.activeBonuses.length > 0 && updatedActiveBonuses && updatedActiveBonuses.length > 0) {
          const bonus = state.activeBonuses[0];
          const updatedBonus = updatedActiveBonuses[0];
          if (bonus.bonusConfig?.type == "PARACHUTE") {
            if (!bonus.parachuteBonusPhase && updatedBonus.parachuteBonusPhase) {
              // eslint-disable-next-line @typescript-eslint/no-empty-function
              addToast(() => {}, t("bonus.bonusPhaseNotification.title"), t("bonus.bonusPhaseNotification.message"), undefined, 10000);
            }
          }
        }
      } catch (error) {
        // Error processing balance response
      }
      const balances = updateCurrencies(action.response.balances, state.balances);

      return {
        ...state,
        toasts: action.response.messages,
        initialBalanceFetched: true,
        balanceUpdating: false,
        bonusOffers: action.response.bonusOffers,
        activeBonuses: action.response.activeBonuses,
        balances,
        balanceError: undefined,
        balanceErrorCount: 0,
        activeCurrency: getActiveCurrency(state, action.response.balances),
      };
    }
    case UserActionTypes.BALANCE_ERROR:
      return { ...state, balanceUpdating: false, balanceError: action.error, balanceErrorCount: (state.balanceErrorCount ?? 0) + 1 };
    case UserActionTypes.USER_INFO_REQUEST:
      return { ...state, userInfoPending: true };
    case UserActionTypes.USER_INFO_ERROR:
      return { ...state, userInfoPending: false };
    case UserActionTypes.USER_INFO_RESPONSE: {
      const loggedIn = action.info.loggedIn == true;
      const status = loggedIn ? LoginStatus.LOGGED_IN : LoginStatus.INITIAL_NOT_AUTHENTICATED;
      // An authenticated session makes any earlier remember-me failure reason moot.
      const loginErrorMessageKey = loggedIn ? undefined : state.loginErrorMessageKey;
      return { ...state, user: action.info, status: status, displayLogin: false, userInfoLoaded: true, userInfoPending: false, loginErrorMessageKey };
    }
    case UserActionTypes.REGISTER_RESPONSE:
      return { ...state, registration: action.response };
    case UserActionTypes.REQUEST_RECOVER_PASSWORD:
      return { ...state, resetPasswordStatus: ResetPasswordStatus.IN_PROGRESS, resetPasswordChannel: action.channel, resetPasswordAddress: action.address };
    case UserActionTypes.REQUEST_RECOVER_PASSWORD_ERROR:
      return { ...state, resetPasswordStatus: ResetPasswordStatus.ERROR };
    case UserActionTypes.RESET_PASSWORD_REQUEST:
      return { ...state, resetPasswordStatus: ResetPasswordStatus.IN_PROGRESS };
    case UserActionTypes.RESET_PASSWORD_RESPONSE:
      return { ...state, resetPasswordStatus: ResetPasswordStatus.SENT };
    case UserActionTypes.RESET_PASSWORD_ERROR:
      return { ...state, resetPasswordStatus: ResetPasswordStatus.ERROR };
    case UserActionTypes.RESET_PASSWORD_CLEAR:
      return { ...state, resetPasswordStatus: undefined };
    case UserActionTypes.SET_ACTIVE_CURRENCY:
      return { ...state, activeCurrency: action.activeCurrency };
    case UserActionTypes.SET_SHOW_BALANCE:
      return { ...state, showBalance: action.show };
    case UserActionTypes.VERIFY_EMAIL_REQUEST:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.IN_PROGRESS, status: LoginStatus.VERIFICATION_REQUIRED, newDevice: action.newDevice };
    case UserActionTypes.VERIFY_EMAIL_RESPONSE:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.READY, manualLoginRequest: action.request, status: LoginStatus.VERIFICATION_REQUIRED };
    case UserActionTypes.VERIFY_EMAIL_ERROR:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.ERROR };
    case UserActionTypes.VERIFY_CHANNEL_CODE_REQUEST:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.IN_PROGRESS };
    case UserActionTypes.VERIFY_CHANNEL_CODE_RESPONSE:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.COMPLETE, manualLoginRequest: undefined };
    case UserActionTypes.VERIFY_CHANNEL_CODE_ERROR:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.ERROR };
    case UserActionTypes.VERIFY_RESET:
      return { ...state, verifyEmailStatus: VerifyPrincipalStatus.NOT_USED };
    case UserActionTypes.TERMS_VERSION_ACCEPT_REQUIRED:
      return { ...state, versionToAccept: action.versionToAccept, manualLoginRequest: action.request, status: LoginStatus.ACCEPT_TERMS_REQUIRED };
    case UserActionTypes.TERMS_VERSION_DECLINED:
      return { ...state, versionToAccept: undefined, manualLoginRequest: undefined, status: LoginStatus.INITIAL_NOT_AUTHENTICATED };
    case UserActionTypes.FACEBOOK_LOGIN_START:
      return { ...state, facebookStatus: FacebookStatus.IN_PROGRESS };
    case UserActionTypes.FACEBOOK_LOGIN_CANCELED:
      return { ...state, facebookStatus: FacebookStatus.NONE };
    case UserActionTypes.FACEBOOK_LOGIN_RESPONSE:
      return { ...state, facebookStatus: FacebookStatus.IN_PROGRESS };
    case UserActionTypes.SET_MATI_STATUS:
      return { ...state, metamapStatus: action.status };
    case UserActionTypes.SET_APP_MODE: {
      const am = action.appMode || AppMode.NONE;
      return { ...state, appMode: am };
    }
    case UserActionTypes.SET_PENDING_PROMO_CODE:
      return { ...state, pendingPromoCode: action.pendingPromoCode };
    case DepositActionType.INIT_DEPOSIT_REQUEST:
      if (state.user && state.user.userSettings) {
        const req = action.request;
        if (req && req.amount && req.activeCurrency) {
          const userSettings = { ...state.user.userSettings };
          userSettings["last_deposit_amount_" + req.activeCurrency] = req.amount;
          return { ...state, user: { ...state.user, userSettings: userSettings } };
        }
      }
      return state;
    case UserActionTypes.SHOW_IOS_INSTALL_GUIDE:
      return { ...state, showAppInstallGuide: action.show };
    case UserActionTypes.SHOW_PUSH_PROMPT:
      return { ...state, showPushPrompt: action.show };
    case UserActionTypes.LEVEL_VIEW_RESPONSE:
      return { ...state, userLevelView: action.response };
    case UserActionTypes.SET_USER_MODAL:
      return { ...state, modal: { verification: action.verification, newUser: action.newUser } };
    case UserActionTypes.CASHBACK_REQUEST:
      return { ...state, requestCachbackStatus: RequestCashbackStatus.IN_PROGRESS };
    case UserActionTypes.CASHBACK_RESPONSE:
      return { ...state, cashbacks: action.response, requestCachbackStatus: RequestCashbackStatus.SUCCESS };
    case UserActionTypes.CASHBACK_ERROR:
      return { ...state, cashbacksError: action.error, requestCachbackStatus: RequestCashbackStatus.ERROR };
    case UserActionTypes.TEMP:
      return { ...state, temp: { user: action.temp } };
    case UserActionTypes.GET_USER_REFERRALS_RESPONSE:
      return { ...state, referrals: action.response };
    case UserActionTypes.GET_USER_REFERRALS_ERROR:
      return { ...state, referralsError: action.error };
    case UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_RESPONSE:
      return { ...state, invitationsMaxLimit: action.response };
    case UserActionTypes.GET_USER_INVITATIONS_MAX_LIMIT_ERROR:
      return { ...state, invitationsMaxLimitError: action.error };
    case UserActionTypes.SET_MANUAL_LOGIN_REQUEST:
      return { ...state, manualLoginRequest: action.manualLoginRequest };
    case UserActionTypes.SET_USER_KYC_STATUS:
      return { ...state, user: { ...state.user, kycStatus: action.kycStatus } };
    case UserActionTypes.SET_USER_KYC_FUNCTIONS:
      return { ...state, user: { ...state.user, kycFunctions: action.kycFunctions } };
    case UserActionTypes.SET_USER_UID:
      return { ...state, user: { ...state.user, userUid: action.userUid } };
    default:
      return state;
  }
}
