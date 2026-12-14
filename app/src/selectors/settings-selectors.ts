import { createSelector } from "reselect";
import { AppContext, CurrencyDefinition, MaintenanceCategory, MaintenanceWindow, TransferLimit } from "../http/protocol";
import { AppState } from "../RootReducer";
import { SettingsState } from "../settings/SettingsReducer";
import { getDateAsNumber } from "../user/ui/utils";
import { getUserAttributes } from "./user-selectors";
import { shouldShowFiatValue } from "../user/ui/utils";

export const getOnrampCurrencies = (state: AppState) => state.settings.settings?.onramperCurrencies;

export const getSettings = (state: AppState) => state.settings.settings;
export const getBlinkLobbyUrl = (state: AppState): string | undefined => {
  const url = state.settings.settings?.blinkLobbyUrl;
  const trimmed = typeof url === "string" ? url.trim() : undefined;
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

export const getCountry = (state: AppState) => state.settings.country;
export const getCountryWithFallback = (state: AppState) => state.user?.user?.country ?? state.settings?.country;
export const getJurisdiction = (state: AppState) => state.settings.jurisdictionId;
export const getSettingsState = (state: AppState) => state.settings;
const EMPTY_TRANSFER_LIMITS: TransferLimit[] = [];
export const getTransferLimits = (state: AppState): TransferLimit[] => {
  return state.settings.settings?.transferLimits ?? EMPTY_TRANSFER_LIMITS;
};
export const getAppContext = (state: AppState) => state.settings.appContext;
export const getIsAppContext = (appContext: AppContext) => createSelector([getAppContext], (context) => context === appContext);
export const getIsAppContextNotNull = (state: AppState) => getAppContext(state) != null;
export const getIsMayaMiniAppContext = (state: AppState) => getIsAppContext(AppContext.MAYAMINIAPP)(state);
export const getIsGlifeContext = (state: AppState) => getIsAppContext(AppContext.GLIFE)(state);

function getActiveMaintenanceForCategory(settings: SettingsState, category: MaintenanceCategory) {
  const cat = settings.maintenance?.productMaintenance?.find((m: MaintenanceWindow) => m.category === category);
  if (cat && cat.enabled && hasMaintenanceStarted(cat, settings.serverTimeOffset)) {
    return cat;
  }
  return undefined;
}

export const getActiveCasinoMaintenance = createSelector([getSettingsState], (settings): MaintenanceWindow | undefined => {
  const category = MaintenanceCategory.CASINO;
  return getActiveMaintenanceForCategory(settings, category);
});

const getCategory = (_: unknown, category: MaintenanceCategory) => category;
export const getMaintenanceAnnounceForCategory = createSelector([getSettingsState, getCategory], (settings, category): MaintenanceWindow | undefined => {
  const cat = settings.maintenance?.productMaintenance?.find((m: MaintenanceWindow) => m.category === category);
  if (cat && cat.enabled && hasMaintenanceBeenAnnounced(cat, settings.serverTimeOffset)) {
    return cat;
  }
  return undefined;
});
export const getActiveSportsbookMaintenance = createSelector([getSettingsState], (settings): MaintenanceWindow | undefined => {
  const category = MaintenanceCategory.SPORTSBOOK;
  return getActiveMaintenanceForCategory(settings, category);
});

export const getActivePokerMaintenance = createSelector([getSettingsState], (settings): MaintenanceWindow | undefined => {
  const category = MaintenanceCategory.POKER;
  return getActiveMaintenanceForCategory(settings, category);
});

export const getActiveRacingMaintenance = createSelector([getSettingsState], (settings): MaintenanceWindow | undefined => {
  const category = MaintenanceCategory.RACING;
  return getActiveMaintenanceForCategory(settings, category);
});
const hasMaintenanceBeenAnnounced = (mw?: MaintenanceWindow, serverTimeOffset?: number) => {
  const now = Date.now() - (serverTimeOffset ?? 0);
  const announceTime = getDateAsNumber(mw?.announceBeforeStart);
  if (announceTime) {
    return now > announceTime;
  }
  return false;
};
const hasMaintenanceStarted = (mw?: MaintenanceWindow, serverTimeOffset?: number) => {
  const now = Date.now() - (serverTimeOffset ?? 0);
  const announceTime = getDateAsNumber(mw?.start);
  if (announceTime) {
    return now > announceTime;
  }
  return false;
};

const EMPTY_CURRENCIES: CurrencyDefinition[] = [];
export const getCurrencyDefinitions = (state: AppState) => state.settings.settings?.currencies ?? EMPTY_CURRENCIES;

export const _getCurrencyCode = (_: unknown, code: string) => code;

export const getCurrencyDefinitionByCode = createSelector([getCurrencyDefinitions, _getCurrencyCode], (currencies, code) => {
  return currencies.find((c) => c.code === code);
});

export const getFiatExchangeCurrencies = createSelector([getCurrencyDefinitions], (currencies) => {
  currencies = currencies.filter((c) => c.cryptoCurrency && !!c.cryptoPrices);
  const fiats: string[] = [];
  currencies.forEach(
    (c) =>
      c.cryptoPrices &&
      Object.keys(c.cryptoPrices).forEach((code) => {
        if (fiats.indexOf(code) == -1) {
          fiats.push(code);
        }
      }),
  );
  return fiats;
});
export const showFiatValue = createSelector([getUserAttributes, getSettings], (attributes, settings) => {
  return shouldShowFiatValue(attributes, settings);
});
export const getPreferredFiatExchange = createSelector([getCurrencyDefinitions, getUserAttributes, getSettings], (currencies, attributes, settings) => {
  let preferred: string | undefined;

  if (attributes.preferredFiatExchangeCurrency) {
    preferred = attributes.preferredFiatExchangeCurrency;
  }
  if (settings?.defaultFiatExchangeCurrency && (!preferred || preferred.length == 0)) {
    preferred = settings.defaultFiatExchangeCurrency;
  }

  currencies = currencies.filter((c) => c.cryptoCurrency && !!c.cryptoPrices);
  const fiats: string[] = [];
  currencies.forEach(
    (c) =>
      c.cryptoPrices &&
      Object.keys(c.cryptoPrices).forEach((code) => {
        if (fiats.indexOf(code) == -1) {
          fiats.push(code);
        }
      }),
  );

  if (preferred) {
    const found = fiats.find((c) => c == preferred);
    if (found) {
      return found;
    }
  }

  return fiats.length > 0 ? fiats[0] : "USD";
});

export const selectTransactionSettings = createSelector([getSettingsState], (settings) => ({
  pokerEnabled: settings.settings?.pokerEnabled,
  casinoEnabled: settings.settings?.casinoEnabled,
  sportsbookEnabled: settings.settings?.sportsbookEnabled,
  racingEnabled: settings.settings?.racingEnabled,
  bundleBonusCurrency: settings.settings?.bundleBonusCurrency,
  sportsbookProviderConfig: settings.settings?.sportsbookConfig,
}));

// Read directly rather than through payments-selectors, which imports this file.
const getWithdrawCurrencyCode = (state: AppState): string | undefined => state.payments.withdraw.activeCurrency;
export const selectShowWithdrawLimitsForActiveCurrency = createSelector(
  [getTransferLimits, getWithdrawCurrencyCode],
  (transferLimits, currencyCode) =>
    !!currencyCode && transferLimits.find((transferLimit) => transferLimit.currency === currencyCode)?.showWithdrawLimitsToPlayer === true,
);
