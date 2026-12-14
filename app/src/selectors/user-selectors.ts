import { createSelector } from "reselect";
import { Contribution, ContributionProduct, Currency } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { AppState } from "../RootReducer";

export const journeyHasReceivePromo = (app: AppState) => {
  if (app.journey.journey?.userAttributes) {
    return !!Object.keys(app.journey.journey?.userAttributes).find((k) => k === "receivePromoCommunication");
  }
  return false;
};
export const getLoggedIn = (state: AppState) => state.user?.user?.loggedIn ?? false;
export const getUserUid = (state: AppState) => state.user?.user?.userUid ?? false;

export const isUserInfoLoaded = (state: AppState) => state.user.user?.loggedIn === true || state.user.user?.loggedIn === false;

export const getCountry = (state: AppState) => state.user?.user?.country;

export const getActiveCurrencyCode = (state: AppState) => {
  return state.user.activeCurrency ?? state.user.user?.currencies?.[0]?.code;
};

export const getUserCountry = (state: AppState) => state.user.user?.country;
const EMPTY_ATTRIBUTES: Record<string, string> = {};
export const getUserAttributes = (state: AppState) => state.user.user?.attributes ?? EMPTY_ATTRIBUTES;
export const gerUserCurrency = (state: AppState) => state.user.activeCurrency;

// The balance response is what populates the top-bar currency; a player holding no
// balances at all never gets one, so its arrival is what settles the question.
export const isActiveCurrencyResolved = (state: AppState): boolean => state.user.activeCurrency !== undefined || state.user.initialBalanceFetched === true;

const EMPTY_USER_CURRENCIES: Currency[] = [];
export const getUserCurrencies = (state: AppState) => state.user?.user?.currencies ?? EMPTY_USER_CURRENCIES;

export const getActiveCurrency = createSelector([gerUserCurrency, getUserCurrencies], (currencyCode, currencies) => {
  if (currencyCode && currencies.length > 0) {
    return currencies.find((c) => c.code == currencyCode) ?? currencies[0];
  } else if (currencies.length > 0) {
    return currencies[0];
  }
  return undefined;
});

const getCurrencyCode = (_: unknown, currencyCode: string) => currencyCode;
export const getCurrencyByCode = createSelector([getUserCurrencies, getCurrencyCode], (currencies, code) => {
  return currencies.find((c) => c.code == code);
});

export const getVisibleCurrencies = createSelector([getUserCurrencies], (currencies) => {
  return currencies.filter((c) => c.visible);
});

export const getBalances = (state: AppState) => state.user.balances ?? [];

export const getHasActiveCasinoBonus = (state: AppState): boolean | undefined => {
  const activeBonus = state.user.activeBonuses?.[0];
  if (activeBonus == null) return false;

  const { contributions = [] } = activeBonus?.bonusConfig?.turnoverContributions ?? {};

  return contributions?.some((c: Contribution) => c.product === ContributionProduct.CASINO);
};

export const getAppMode = (state: AppState) => state.user.appMode;

export const getUserLevelView = (state: AppState) => state.user.userLevelView;

export const getReferrals = createSelector([(state: AppState) => state.user.referrals], (referrals) => ({
  invitations: referrals?.invitations ?? { inProgress: [], completed: [] },
  inviterDetails: referrals?.inviterDetails ?? null,
}));

export const getInvitationsMaxLimit = createSelector([(state: AppState) => state.user.invitationsMaxLimit], (invitationsMaxLimit) => ({
  invitationMaxLimitPerUser: invitationsMaxLimit?.invitationMaxLimitPerUser ?? 0,
}));

export const getBalanceUpdaterData = createSelector(
  [
    (state: AppState) => state.user.status,
    (state: AppState) => state.user.balanceError,
    (state: AppState) => state.user.balanceErrorCount,
    (state: AppState) => state.user.balanceUpdating,
    (state: AppState) => state.settings.balanceUpdateFrequency,
    (state: AppState) => state.user.activeCurrency,
  ],
  (status, error, errorCount, balanceUpdating, balanceUpdateFrequency, activeCurrency) => ({
    loggedIn: LoginStatus.LOGGED_IN === status,
    error,
    errorCount,
    balanceUpdating,
    balanceUpdateFrequency,
    activeCurrency,
  }),
);

export const getManualLoginRequest = (state: AppState) => state.user.manualLoginRequest;
