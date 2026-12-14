import { createSelector } from "reselect";

import { CategoriesByPage, extractGamesByCategory, extractStudios, GamesByPage, isGameAvailable, PageStudio } from "../casino/CasinoActions";
import { CasinoState, StandaloneCategoryStatus } from "../casino/CasinoReducer";
import { Banner, BannerCarousel, BaseContent, CasinoBannerPayload, GameListSection } from "../contenful/types";
import {
  CasinoCurrencies,
  CasinoGameInfo,
  CasinoGameInfo as CasinoGame,
  CasinoLobby,
  CasinoLobbyCategory,
  CasinoLobbyCategoryType,
  CasinoPage,
  CasinoPageTab,
  CasinoStudio,
  CentralImagesConfig,
  CurrencyDefinition,
  GameTag,
  Jackpot,
  Settings,
} from "../http/protocol";
import { DynamicContentEnum } from "../landingpage/pagesection/DynamicContentView";
import { AppState } from "../RootReducer";
import CurrencyFormatter from "../utils/CurrencyFormatter";
import { Device } from "../utils/Device";
import { getAllCasinoBonusGameIds } from "./bonus-selectors";
import { getCountry as getSettingsCountry, getCurrencyDefinitions, getJurisdiction, getSettings } from "./settings-selectors";
import { getJackpots } from "./shared-selectors";
import { getActiveCurrency, getActiveCurrencyCode, getCountry, getLoggedIn, getUserAttributes } from "./user-selectors";

export const getCasinoState = (app: AppState) => app.casino;
export const isSupportedPlatform = (g?: CasinoGame) => {
  if (g) {
    if (Device.isMobile() && g.mobileExternalId) {
      return true;
    } else if (!Device.isMobile() && g.externalId) {
      return true;
    }
    return false;
  }
  return false;
};

export const isSupportedCurrency = (g?: CasinoGame, casinoCurrencies?: CasinoCurrencies[], activeCurrency?: string, loggedIn?: boolean) => {
  if (!casinoCurrencies || !g) {
    return false;
  }

  if (!activeCurrency || !loggedIn) {
    return true;
  }

  if (loggedIn === undefined) {
    return true;
  }

  const c: CasinoCurrencies | undefined = casinoCurrencies.find((c) => c.studioId == g.studioId);
  if (c && c.currencies) {
    const allowed = c.currencies.find((currency) => currency == activeCurrency);
    if (allowed) {
      return true;
    }
  }
  return false;
};

export function isStudioAllowed(s?: CasinoStudio, country?: string) {
  if (!country || country.trim().length == 0) {
    return true;
  }
  if (!s) {
    return true;
  }
  if (s.allowedCountries && s.allowedCountries.trim().length > 0) {
    const codes = s.allowedCountries.split(",");
    return codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  if (s.blockedCountries && s.blockedCountries.trim().length > 0) {
    const codes = s.blockedCountries.split(",");
    return !codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  return true;
}

export function isGameAllowed(g?: CasinoGame, s?: CasinoStudio, country?: string) {
  if (!country || country.trim().length == 0) {
    return true;
  }
  // First check settings on game level
  if (!g) {
    return true;
  }
  if (g.allowedCountries && g.allowedCountries.trim().length > 0) {
    const codes = g.allowedCountries.split(",");
    return codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  if (g.blockedCountries && g.blockedCountries.trim().length > 0) {
    const codes = g.blockedCountries.split(",");
    return !codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  // If there are no game level settings, check settings on studio level
  if (!s) {
    return true;
  }
  if (s.allowedCountries && s.allowedCountries.trim().length > 0) {
    const codes = s.allowedCountries.split(",");
    return codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  if (s.blockedCountries && s.blockedCountries.trim().length > 0) {
    const codes = s.blockedCountries.split(",");
    return !codes.some((c) => c.trim().toLowerCase() == country.toLowerCase());
  }
  return true;
}

export const getSearchValue = (state: AppState) => state.casino?.searchValue;

export const getSelectedTabId = (state: AppState) => state.casino?.selectedTabId;

export const getLobby = (state: AppState) => state.casino.lobby;

const EMPTY_GAMES_BY_PAGE: GamesByPage[] = [];
export const getFavouritesByPage = (state: AppState) => state.casino.favouriteGamesByPage ?? EMPTY_GAMES_BY_PAGE;

export const getDefaultPage = (state: AppState) => state.casino.lobby?.pages?.find((p) => p.defaultPage) ?? undefined;

export const getSelectedPage = (state: AppState): CasinoPage | undefined =>
  state.casino.lobby?.pages?.find((p) => p.id == state.casino.selectedPageId) ?? undefined;
export const getSelectedPageName = createSelector([getSelectedPage, getDefaultPage], (selectedPage, defaultPage) => {
  if (selectedPage) {
    return selectedPage.name;
  } else if (defaultPage) {
    return defaultPage.name;
  } else {
    return "Games";
  }
});
// Stable empty references so these input selectors don't return a fresh value on
// every call (which trips reselect's input-stability dev check and breaks memoization).
const EMPTY_GAMES: { [index: string]: CasinoGameInfo } = {};
const EMPTY_STUDIOS_MAP: { [index: string]: CasinoStudio } = {};
export const getGames = (app: AppState) => app.casino.lobby?.games ?? EMPTY_GAMES;
const getStudiosMap = (state: AppState) => state.casino.lobby?.studios ?? EMPTY_STUDIOS_MAP;
// Memoized: Object.values() allocates a new array each call, so wrap it in a selector
// keyed on the studios map identity.
export const getStudios = createSelector([getStudiosMap], (studios) => Object.values(studios));

const isStudioInPage = (s: CasinoStudio, p?: CasinoPage, studios?: PageStudio[]) => {
  if (!p || !studios) {
    return false;
  }
  const pageStudio = studios.find((s) => s.id === p.id);
  if (pageStudio) {
    return !!pageStudio?.studios?.find((studioId) => studioId === s.id);
  }
  return false;
};

export const getStudiosInOrder = createSelector(
  [getStudios, getCountry, getSelectedPage, getCasinoState, getSettingsCountry],
  (studios, country, selectedPage, state, settingsCountry) => {
    let finalCountry = country;
    if (!finalCountry) {
      finalCountry = settingsCountry;
    }
    studios = studios.filter((s) => isStudioAllowed(s, finalCountry) && isStudioInPage(s, selectedPage, state.studiosInPage));
    studios?.sort((a, b) => (a?.name ?? "").localeCompare(b?.name ?? ""));
    return studios;
  },
);
const _getSelectedPageId = (state: AppState): number | undefined => state.casino.selectedPageId;

const EMPTY_PAGES: CasinoPage[] = [];
export const getPages = (state: AppState): CasinoPage[] => state.casino.lobby?.pages ?? EMPTY_PAGES;
export const getSelectedPageId = createSelector([getPages, _getSelectedPageId], (pages, selectedPageId) => {
  return selectedPageId ?? pages?.find((p) => p.defaultPage)?.id ?? undefined;
});

const EMPTY_TAGS_MAP: { [index: string]: GameTag } = {};
const getTagsMap = (state: AppState) => state.casino.lobby?.tags ?? EMPTY_TAGS_MAP;
// Memoized: Object.values() allocates a new array each call.
export const getTags = createSelector([getTagsMap], (tags) => Object.values(tags));

export function findTagsByPage(
  lobby?: CasinoLobby,
  gamesByCategory?: CategoriesByPage[],
  selectedPage?: CasinoPage,
  activeCurrency?: string,
  loggedIn?: boolean,
  country?: string,
  tags?: GameTag[],
): GameTag[] {
  const gamesInPage = (gamesByCategory ?? []).find((p) => p.id == selectedPage?.id)?.categories?.flatMap((c) => c.games) ?? [];

  return tags?.filter((tag) => tag.display).filter((tag) => gamesInPage.some((g) => g.gameTags?.some((tagId: number) => tag.id == tagId))) ?? [];
}

export const isSearching = (state: AppState) => (state.casino.searchValue && state.casino.searchValue.length > 0 ? true : false);
export const getSelectedCategoryId = (state: AppState) => state.casino.selectedCategoryId;

export interface CasinoStudioLink {
  studio?: CasinoStudio;
  game?: CasinoGameInfo;
}
export interface CategoryStudios {
  categoryId?: number;
  links?: CasinoStudioLink[];
}
export interface GameState {
  games: CasinoGame[][];
  categories: CasinoLobbyCategory[];
  favourites: CasinoGame[];
  recentlyPlayed: CasinoGame[];
  currentTab?: CasinoPageTab;
  categoryStudios?: CategoryStudios[];
  availableStudios: CasinoStudio[];
  restrictedStudios: CasinoStudio[];
  availableTags: GameTag[];
  images?: CentralImagesConfig;
  userFavouritedgames: CasinoGame[];
}

export function extractCategoryTitle(cat?: CasinoPageTab) {
  return cat?.name ?? "";
}
export const isDefaultPage = (app: AppState): boolean => {
  const defaultId = app.casino.lobby?.pages?.find((p) => p.defaultPage)?.id ?? -1;
  return defaultId === app.casino.selectedPageId;
};

export const getStandaloneCategory = (state: AppState): CasinoLobbyCategory | undefined => state.casino.standaloneCategory;
export const getStandaloneCategoryId = (state: AppState): number | undefined => state.casino.standaloneCategoryId;
export const getStandaloneCategoryStatus = (state: AppState): StandaloneCategoryStatus | undefined => state.casino.standaloneCategoryStatus;

/**
 * The fetched standalone category, but only when it is the one the current route selected and its
 * fetch succeeded — so a stale or in-flight fetch never renders for a different (or in-lobby) route.
 */
export const getStandaloneCategoryForSelected = createSelector(
  [getStandaloneCategory, getStandaloneCategoryId, getStandaloneCategoryStatus, getSelectedCategoryId],
  (category, categoryId, status, selectedCategoryId) => (status === "done" && categoryId === selectedCategoryId ? category : undefined),
);

export const getSelectedCategory = createSelector(
  [getSelectedCategoryId, getPages, getStandaloneCategoryForSelected],
  (selectedCategoryId, pages, standaloneCategory) => findCategory(pages, selectedCategoryId) ?? standaloneCategory,
);

export const getFavouritesBySelectedPage = createSelector([getFavouritesByPage, getSelectedPage, getLobby], (favouritesByPage, selectedPage, lobby) => {
  const ids = favouritesByPage?.find((p) => p?.pageId == selectedPage?.id)?.ids ?? [];
  return ids.map((id) => lobby?.games?.["" + id] ?? {});
});
export const getPageTabs = createSelector([getPages, _getSelectedPageId], (pages, selectedPageId) => {
  return pages.find((p) => p.id == selectedPageId)?.tabs ?? [];
});

export const getSelectedPageTab = createSelector([getSelectedTabId, getPageTabs], (selectedTabId, tabs) => {
  return tabs?.find((t) => t.id == selectedTabId);
});

export const getSurpriseEnabled = createSelector([getSelectedPageTab], () => {
  return false;
});

export const findCategory = (pages?: CasinoPage[], catId?: number) => {
  if (!pages || typeof catId == "undefined") {
    return undefined;
  }
  for (let i = 0; i < pages.length; i++) {
    const tabs = pages[i].tabs ?? [];
    for (let j = 0; j < tabs.length; j++) {
      const categories = tabs[j].categories ?? [];
      const category = categories.find((c) => c.id == catId);
      if (category) {
        return category;
      }
    }
  }
  return undefined;
};

/**
 * The lobby's name for a category, memoised (per category id — weakMapMemoize) so the
 * page×tab×category scan runs when the lobby changes rather than once per subscribed
 * component per dispatch.
 */
export const getCategoryName = createSelector([getPages, (_: AppState, catId?: number) => catId], (pages, catId) => findCategory(pages, catId)?.name);

/** Whether the lobby carries any game at all — an empty map says nothing about which ids are real. */
export const hasLobbyGames = createSelector([getLobby], (lobby) => !!lobby?.games && Object.keys(lobby.games).length > 0);

export const getIsFilterActiveBonusGames = (state: AppState): boolean | undefined => state.casino.isFilterActiveBonusGames;

export const getSelectedBonusOfferConfigId = (state: AppState): number | undefined => state.casino.selectedBonusOfferConfigId;

export const getRecentlyPlayedGamesByPage = (app: AppState) => app.casino.recentlyPlayedGamesByPage ?? EMPTY_GAMES_BY_PAGE;

function extractGamesToRender(
  games: { [index: string]: CasinoGameInfo },
  gameIds: number[],
  maxNrOfGames: number,
  currencies: CasinoCurrencies[],
  activeCurrency?: string,
  loggedIn?: boolean,
  cs?: CasinoStudio[],
  country?: string,
  showAll?: boolean,
  hideRestricted?: boolean,
) {
  const filtered = [];
  if (maxNrOfGames <= 0) {
    maxNrOfGames = MAX_NR_OF_GAMES_RENDERED;
  }
  for (let i = 0; i < gameIds.length; i++) {
    const game = games[gameIds[i]];
    if (!game) {
      continue;
    }
    if (includeGame(game, cs, country, currencies, activeCurrency, loggedIn, hideRestricted)) {
      filtered.push(game);
    }
    if (!showAll && filtered.length > maxNrOfGames) {
      break;
    }
  }
  return filtered;
}

function filterLobbyGamesOnIds(games: { [index: string]: CasinoGameInfo }, ids: number[]): { [index: string]: CasinoGameInfo } {
  const filteredGames: { [index: string]: CasinoGameInfo } = {};

  for (const key in games) {
    if (ids.includes(Number(key))) {
      const game = games[key];
      if (typeof game === "object") {
        filteredGames[key] = game;
      }
    }
  }

  return filteredGames;
}

function filterGamesOnCasinoBonus(
  lobbyGames: { [index: string]: CasinoGameInfo },
  favouriteIds: number[],
  recentlyPlayedIds: number[],
  selectedGames: CasinoGameInfo[],
  ids: number[],
) {
  return {
    lobbyGames: filterLobbyGamesOnIds(lobbyGames, ids),
    favouritesByPage: favouriteIds.filter((id) => ids.includes(id)),
    recentlyPlayedByPage: recentlyPlayedIds.filter((id) => ids.includes(id)),
    selectedGames: selectedGames.filter((game) => ids.includes(game?.id as number)),
  };
}

export function isGameAllowedByJurisdictions(game: CasinoGameInfo, userJurisdictionId: string): boolean {
  if (!game.jurisdictions || game.jurisdictions.length === 0) {
    return true;
  }
  if (game.jurisdictions.includes(1)) {
    return true;
  }
  return game.jurisdictions.some((jurisdictionId) => jurisdictionId.toString() === userJurisdictionId);
}

export const getSelectedGames = (app: AppState) => app.casino.selectedGames;
export const MAX_NR_OF_GAMES_RENDERED = 50;
export const getFilteredGames = createSelector(
  [
    getLobby,
    getSelectedTabId,
    getSelectedPageId,
    getSelectedCategoryId,
    getFavouritesByPage,
    getRecentlyPlayedGamesByPage,
    getActiveCurrencyCode,
    getLoggedIn,
    getCountry,
    getSettingsCountry,
    getJurisdiction,
    getSelectedGames,
    getSearchValue,
    getIsFilterActiveBonusGames,
    getAllCasinoBonusGameIds,
    getLoggedIn,
    getStandaloneCategoryForSelected,
    (_: AppState, studios: number[]) => studios,
    (_: AppState, _studios: number[], tags: number[]) => tags,
  ],
  (
    lobby,
    selectedTabId,
    selectedPageId,
    selectedCategoryId,
    favouritesByPage,
    recentlyPlayedByPage,
    activeCurrency,
    loggedIn,
    country,
    settingsCountry,
    jurisdíctionId,
    selectedGames,
    searchValue,
    isFilterActiveBonusGames,
    allCasinoBonusGameIds,
    isLoggedIn,
    standaloneCategory,
    selectedStudios,
    selectedTags,
  ) => {
    let games: CasinoGame[][] = [];
    let displayFavourites = false;
    const pages = lobby?.pages ?? [];
    let tab: CasinoPageTab | undefined;

    if (isFilterActiveBonusGames && isLoggedIn) {
      const filteredLists = filterGamesOnCasinoBonus(
        lobby?.games ?? {},
        favouritesByPage[0]?.ids ?? [],
        recentlyPlayedByPage[0]?.ids ?? [],
        selectedGames ?? [],
        allCasinoBonusGameIds,
      );

      if (lobby != null) {
        const { lobbyGames } = filteredLists;
        lobby = { ...lobby, games: lobbyGames };
      }
      favouritesByPage = [{ ...favouritesByPage[0], ids: filteredLists.favouritesByPage }, ...favouritesByPage.slice(1)];
      recentlyPlayedByPage = [{ ...recentlyPlayedByPage[0], ids: filteredLists.recentlyPlayedByPage }, ...recentlyPlayedByPage.slice(1)];
      selectedGames = filteredLists.selectedGames;
    }

    if (!country) {
      country = settingsCountry;
    }
    const selectedPage = pages.find((p) => p.id == selectedPageId);
    if (!selectedPage?.tabs?.find((t) => t.id == selectedTabId)) {
      selectedTabId = selectedPage?.tabs?.[0]?.id;
    }
    if (!selectedPage) {
      if (typeof selectedCategoryId != "undefined") {
        const p = pages.find((p) => p.tabs?.find((t) => t.categories?.find((c) => c.id == selectedCategoryId)));
        selectedPageId = p?.id;
      } else {
        selectedPageId = pages.find((p) => p.defaultPage === true)?.id ?? -1;
      }
    }

    const tabs = selectedPage?.tabs ?? [];

    const showSelectedCategory = typeof selectedCategoryId != "undefined";
    let selectedCat;
    let studios = selectedPage?.studios?.map((id) => lobby?.studios?.["" + id] ?? {}) ?? [];
    if (showSelectedCategory) {
      let filtered: CasinoGameInfo[] = [];
      // An off-lobby category carries only its game ids; the full lobby game map below still holds
      // every game they name.
      const category = findCategory(lobby?.pages, selectedCategoryId) ?? standaloneCategory;
      if (category) {
        selectedCat = category;
        const allGamesInCategory = category.games;
        filtered = extractGamesToRender(
          lobby?.games ?? {},
          allGamesInCategory ?? [],
          -1,
          lobby?.currencies ?? [],
          activeCurrency,
          loggedIn,
          studios,
          country,
          true,
        ).filter((game) => isGameAllowedByJurisdictions(game, jurisdíctionId ?? ""));
      } else {
        filtered = [];
      }
      games = [filtered];
    } else if (selectedStudios?.length > 0 || selectedTags?.length > 0 || (searchValue && searchValue.length)) {
      games = selectedGames ? [selectedGames] : [];
    } else {
      if (tabs.length > 0 && tabs[0].id == selectedTabId) {
        displayFavourites = true;
      }
      tab = tabs.find((t) => t.id == selectedTabId);
      if (tab && tab.categories && tab.categories.length > 0) {
        games =
          tab?.categories?.map((c) => {
            const allGamesInCategory = c.games;
            const renderGamesInCategory = extractGamesToRender(
              lobby?.games ?? {},
              allGamesInCategory ?? [],
              c.maxNrOfGames ?? -1,
              lobby?.currencies ?? [],
              activeCurrency,
              loggedIn,
              studios,
              country,
              false,
              selectedPage?.hideCountryRestrictedGames,
            ).filter((game) => isGameAllowedByJurisdictions(game, jurisdíctionId ?? ""));
            return renderGamesInCategory ?? [];
          }) ?? [];
      }
    }

    let favouritesToDisplay: CasinoGameInfo[] = [];
    let recentlyToDisplay: CasinoGameInfo[] = [];
    const allStudios = Object.values(lobby?.studios ?? {});
    const favGames = favouritesByPage.find((f) => f.pageId === selectedPageId)?.ids?.map((id) => lobby?.games?.["" + id] ?? {}) ?? [];
    if (displayFavourites) {
      favouritesToDisplay = favGames.filter((g) => includeGame(g, allStudios, country, lobby?.currencies ?? [], activeCurrency, loggedIn, true)) ?? [];
      const recentGames = recentlyPlayedByPage.find((f) => f.pageId == selectedPageId)?.ids?.map((id) => lobby?.games?.["" + id] ?? {}) ?? [];
      recentlyToDisplay = recentGames.filter((g) => includeGame(g, allStudios, country, lobby?.currencies ?? [], activeCurrency, loggedIn, true)) ?? [];
    }

    const categoryStudios = tab?.categories
      ?.filter((c) => c.categoryType === CasinoLobbyCategoryType.STUDIO_SELECTION)
      .map((c) => {
        const links = extractStudios(c, allStudios, c.games?.map((g) => lobby?.games?.["" + g] ?? {}) ?? []);
        return {
          categoryId: c.id,
          links: links?.filter((cs) => {
            if (
              cs.game &&
              includeGame(cs.game, allStudios, country, lobby?.currencies ?? [], activeCurrency, loggedIn, selectedPage?.hideCountryRestrictedGames)
            ) {
              return true;
            } else if (isStudioAllowed(cs.studio, country)) {
              return true;
            }
            return false;
          }),
        };
      });

    studios = studios.sort((a, b) => {
      return (a.name ?? "").localeCompare(b.name ?? "");
    });
    let tags = selectedPage?.gameTags?.map((id) => lobby?.tags?.["" + id] ?? {}).filter((t) => t.display === true) ?? [];
    tags = tags.sort((a, b) => {
      return (a.name ?? "").localeCompare(b.name ?? "");
    });

    const gameState: GameState = {
      games: games,
      favourites: favouritesToDisplay,
      recentlyPlayed: recentlyToDisplay,
      currentTab: tab,
      categories: tab?.categories ?? (showSelectedCategory && selectedCat ? [selectedCat] : []),
      categoryStudios: categoryStudios,
      availableStudios: studios?.filter((s) => isStudioAllowed(s, country)) ?? [],
      restrictedStudios: !selectedPage?.hideCountryRestrictedGames ? (studios?.filter((s) => !isStudioAllowed(s, country)) ?? []) : [],
      availableTags: tags,
      images: lobby?.images,
      userFavouritedgames: favGames,
    };

    return gameState;
  },
);

export const includeGame = (
  g: CasinoGameInfo,
  cs?: CasinoStudio[],
  country?: string,
  currencies?: CasinoCurrencies[],
  activeCurrency?: string,
  loggedIn?: boolean,
  hideRestricted?: boolean,
) => {
  const gameAllowed = isGameAllowed(
    g,
    (cs ?? []).find((s) => s.id === g?.studioId),
    country,
  );
  if ((hideRestricted && !loggedIn && !gameAllowed) || (loggedIn && !gameAllowed)) {
    return false;
  } else if (!isGameAvailable(g, currencies ?? [], activeCurrency, loggedIn)) {
    return false;
  }
  return true;
};

export const getVisibleStudios = createSelector([getStudios, getCountry], (studios, country) => {
  return studios?.filter((s) => isStudioAllowed(s, country));
});

export const getCasinoGames = (state: AppState) => state.casino.lobby?.games;

export const getCasinoBanners = (state: AppState) => state.contentful.casinoBanner;
export const getCasinoPages = (state: AppState) => state.contentful.casinoPage;

export interface CasinoGameBanners {
  casinoPageId?: number;
  banners: CasinoBannerPayload[];
  bannerGames: CasinoGame[];
}

const getId = (_: unknown, id: number) => id;

export const getTabsByPageId = createSelector([getPages, getId], (pages, id: number) => {
  return pages.find((p) => p.id == id)?.tabs ?? [];
});

export const findFiatCurrency = (code?: string, currencies?: CurrencyDefinition[]): CurrencyDefinition | undefined => {
  if (!code || !currencies) {
    return undefined;
  }
  for (let i = 0; i < currencies.length; i++) {
    if (currencies[i].cryptoPrices?.[code]) {
      return currencies[i].cryptoPrices?.[code].currencyDefinition;
    }
  }
  return undefined;
};
export const getJackpotById = (
  jackpots: Jackpot[],
  settings?: Settings,
  currencies?: CurrencyDefinition[],
  activeCurrency?: CurrencyDefinition,
  userAttributes?: Record<string, unknown>,
  id?: string,
  jackpotCurrency?: string,
) => {
  const jackpot: Jackpot | undefined = jackpots.find((j) => j.externalId === id);
  if (!jackpot) {
    return undefined;
  }
  if (!currencies) {
    currencies = [];
  }

  let currency: CurrencyDefinition | undefined = undefined;

  //if we have an active currency
  if (jackpotCurrency) {
    currency = currencies.find((c) => c.code === jackpotCurrency);
    if (!currency) {
      currency = findFiatCurrency(jackpotCurrency, currencies);
    }
  } else if (activeCurrency) {
    //if crypto
    if (activeCurrency.cryptoCurrency == true) {
      if (userAttributes?.["preferredFiatExchangeCurrency"]) {
        currency = findFiatCurrency(userAttributes["preferredFiatExchangeCurrency"] as string, currencies);
      }
      if (!currency) {
        currency = findFiatCurrency(settings?.defaultFiatExchangeCurrency, currencies);
      }
    } else {
      currency = activeCurrency;
    }
  } else {
    if (currencies.length > 0) {
      if (currencies[0].cryptoCurrency == true) {
        currency = findFiatCurrency(settings?.defaultFiatExchangeCurrency, currencies);
      } else {
        currency = currencies[0];
      }
    }
  }

  if (jackpot && currency) {
    const balances = jackpot.pools?.map((p) => p.pool?.find((b) => b.currencyCode === currency?.code)?.amount ?? 0);

    if (balances) {
      const max = Math.max(...balances);
      if (max != 0) {
        return { formattedAmount: CurrencyFormatter.jackpotFormat(currency, max), amount: max, currency: currency };
      }
    }
  }
  return undefined;
};
export const getJackpotAmountByGame = createSelector(
  [getJackpots, getSettings, getCurrencyDefinitions, getActiveCurrency, getUserAttributes, getId],
  (jackpots, settings, currencies, activeCurrency, userAttributes, id) => {
    const jackpot: Jackpot | undefined = jackpots.find((j) => j.games?.find((g) => g.id === id) ?? false);
    let currency: CurrencyDefinition | undefined = undefined;

    //if we have an active currency
    if (activeCurrency) {
      //if crypto
      if (activeCurrency.cryptoCurrency == true) {
        if (userAttributes?.["preferredFiatExchangeCurrency"]) {
          currency = findFiatCurrency(userAttributes["preferredFiatExchangeCurrency"] as string, currencies);
        }
        if (!currency) {
          currency = findFiatCurrency(settings?.defaultFiatExchangeCurrency, currencies);
        }
      } else {
        currency = activeCurrency;
      }
    } else {
      if (currencies.length > 0) {
        if (currencies[0].cryptoCurrency == true) {
          currency = findFiatCurrency(settings?.defaultFiatExchangeCurrency, currencies);
        } else {
          currency = currencies[0];
        }
      }
    }

    if (jackpot && currency) {
      const balances = jackpot.pools?.map((p) => p.pool?.find((b) => b.currencyCode === currency?.code)?.amount ?? 0);
      if (balances) {
        const max = Math.max(...balances);
        if (max != 0) {
          return CurrencyFormatter.jackpotFormat(currency, max);
        }
      }
    }
    return undefined;
  },
);

export const getCasinoGameById = createSelector([getCasinoGames, getId], (games, id) => {
  return games?.["" + id];
});

export const getDefaultPageId = (state: AppState) => state.casino.lobby?.pages?.find((p) => p.defaultPage)?.id ?? undefined;

export interface BannerJackpotAmount {
  id: string;
  formattedAmount?: string;
  jackpotCurrency?: string;
  amount?: number;
  currency?: CurrencyDefinition;
}

export const getCasinoGameBanners = createSelector(
  [
    getCasinoPages,
    getCountry,
    getGames,
    _getSelectedPageId,
    getDefaultPageId,
    getJackpots,
    getSettings,
    getCurrencyDefinitions,
    getActiveCurrency,
    getUserAttributes,
  ],
  (pages, country, games, selectedPageId, defaultCasinoPageId, jackpots, settings, currencies, activeCurrency, userAttributes) => {
    if (!pages) {
      return undefined;
    }

    let page = pages.find((p) => p.casinoPageId == selectedPageId);
    if (!page) {
      page = pages.find((p) => p.casinoPageId == defaultCasinoPageId);
    }

    const casinoBanners = page?.banners ?? [];

    const banners = casinoBanners?.filter((banner: CasinoBannerPayload) => {
      let geoCode = country?.toLowerCase() || "";
      geoCode = geoCode.toLocaleLowerCase();
      //remove excluded banners
      let excludedCountries: string[] = [];
      if (banner.excludedCountries && Array.isArray(banner.excludedCountries)) {
        excludedCountries = banner.excludedCountries;
      } else if (typeof banner.excludedCountries === "string") {
        excludedCountries = banner.excludedCountries?.split(",") ?? [];
      }

      let includedCountries: string[] = [];
      if (banner.includedCountries && Array.isArray(banner.includedCountries)) {
        includedCountries = banner.includedCountries;
      } else if (typeof banner.includedCountries === "string") {
        includedCountries = banner.includedCountries?.split(",") ?? [];
      }

      const excluded = excludedCountries && excludedCountries.map((b) => b.toLowerCase());
      const included = includedCountries && includedCountries.map((b) => b.toLowerCase());
      if (excluded && excluded.indexOf(geoCode) != -1) {
        return false;
      }
      //if includedCountries have items but the geo code is not in the array filter out the banner
      if (included && included.length > 0 && included.indexOf(geoCode) == -1) {
        return false;
      }

      return true;
    });

    const bannerGames = banners?.filter((b) => !!games?.["" + b.gameId]).map((b) => games?.["" + b.gameId]);
    const formattedJackpots: BannerJackpotAmount[] = [];
    banners.forEach((b) => {
      if (b.jackpotId) {
        const jp = getJackpotById(jackpots, settings, currencies, activeCurrency, userAttributes, b.jackpotId, b.jackpotCurrency);
        if (jp) {
          formattedJackpots.push({
            id: b.jackpotId,
            formattedAmount: jp?.formattedAmount,
            jackpotCurrency: b.jackpotCurrency,
            amount: jp?.amount,
            currency: jp?.currency,
          });
        }
      }
    });

    return {
      casinoPageId: page?.casinoPageId ?? undefined,
      banners: banners,
      bannerGames: bannerGames,
      jackpots: formattedJackpots,
    };
  },
);

export const getCarouselBanner = (_: unknown, cb: BannerCarousel) => cb;

export const getGamesFromBanners = createSelector(
  [
    getCarouselBanner,
    getCountry,
    getGames,
    _getSelectedPageId,
    getDefaultPageId,
    getJackpots,
    getSettings,
    getCurrencyDefinitions,
    getActiveCurrency,
    getUserAttributes,
  ],
  (bc, country, games, selectedPageId, defaultCasinoPageId, jackpots, settings, currencies, activeCurrency, userAttributes) => {
    const casinoBanners = bc?.banners ?? [];

    const banners = casinoBanners?.filter((banner: Banner) => {
      let geoCode = country?.toLowerCase() || "";
      geoCode = geoCode.toLocaleLowerCase();

      let excludedCountries: string[] = [];
      if (banner.excludedCountries && Array.isArray(banner.excludedCountries)) {
        excludedCountries = banner.excludedCountries;
      } else if (typeof banner.excludedCountries === "string") {
        excludedCountries = banner.excludedCountries?.split(",") ?? [];
      }
      let includedCountries: string[] = [];
      if (banner.includedCountries && Array.isArray(banner.includedCountries)) {
        includedCountries = banner.includedCountries;
      } else if (typeof banner.includedCountries === "string") {
        includedCountries = banner.includedCountries?.split(",") ?? [];
      }

      //remove excluded banners
      const excluded = excludedCountries.map((b) => b.toLowerCase());
      const included = includedCountries.map((b) => b.toLowerCase());
      if (excluded && excluded.indexOf(geoCode) != -1) {
        return false;
      }
      //if includedCountries have items but the geo code is not in the array filter out the banner
      if (included && included.length > 0 && included.indexOf(geoCode) == -1) {
        return false;
      }
      return true;
    });

    const bannerGames = banners?.filter((b) => !!games?.["" + b.gameId]).map((b) => games?.["" + b.gameId]);

    const formattedJackpots: BannerJackpotAmount[] = [];
    banners.forEach((b) => {
      if (b.jackpotId) {
        const jp = getJackpotById(jackpots, settings, currencies, activeCurrency, userAttributes, b.jackpotId, b.jackpotCurrency);
        if (jp) {
          formattedJackpots.push({
            id: b.jackpotId,
            formattedAmount: jp?.formattedAmount,
            jackpotCurrency: b.jackpotCurrency,
            amount: jp?.amount,
            currency: jp?.currency,
          });
        }
      }
    });

    return {
      banners: banners,
      bannerGames: bannerGames,
      jackpots: formattedJackpots,
    };
  },
);

export const getDefaultTabId = createSelector([getPageTabs], (tabs) => {
  return tabs.length > 0 ? tabs[0].id : undefined;
});
export const getDefaultPageStartTab = createSelector([getPages], (pages) => {
  return pages.find((p) => p.defaultPage)?.tabs?.[0]?.id ?? undefined;
});

export interface CategoryGames {
  categoryId: number;
  maxNrOfGames?: number;
  games: CasinoGameInfo[];
}

export const _getBaseContent = (_: AppState, content: BaseContent[]) => content;
export const selectGamesFromGameList = createSelector(
  [_getBaseContent, getCasinoState, getLoggedIn, getActiveCurrencyCode, getSettingsCountry, getCountry],
  (baseContent, casino, loggedIn, activeCurrency, settingsCountry, country) => {
    return getGamesFromGameList(baseContent, casino, loggedIn, activeCurrency, country ? country : settingsCountry);
  },
);
/**
 * This method is not cached and should only be used together with caching/rendering improvements
 */
export const getGamesFromGameList = (dynamicContent: BaseContent[], casino: CasinoState, loggedIn?: boolean, activeCurrency?: string, country?: string) => {
  const selection: GameListSection[] = (dynamicContent ?? [])
    .filter((dc) => dc._contentType == DynamicContentEnum.GAMELISTSECTION)
    .filter((dc: GameListSection) => (dc.listOfGamePromo ?? []).length == 0 && typeof dc.categoryId != "undefined");

  const lobby = casino.lobby;
  if (!selection || selection.length == 0) {
    return [];
  }
  const categories: CasinoLobbyCategory[] = selection.map((s) => findCategory(lobby?.pages, s.categoryId) ?? { games: [] });
  let allGames = Object.values(lobby?.games ?? []);
  allGames = allGames.filter((g: CasinoGame) => {
    const currencies = lobby?.currencies ?? [];
    const casinoStudios = Object.values(lobby?.studios ?? {});
    return (
      isGameAvailable(g, currencies, activeCurrency, loggedIn) &&
      isGameAllowed(
        g,
        (casinoStudios ?? []).find((s) => s.id === g.studioId),
        country,
      )
    );
  });
  let games: CasinoGame[][] = [];
  if (categories) {
    games = extractGamesByCategory(categories, allGames, Device.isMobile());
    games = games.map((arr, index) => {
      if (arr.length > (selection[index].maxNrOfGames ?? 5)) {
        return arr.slice(0, selection[index].maxNrOfGames ?? 5);
      }
      return arr;
    });
  }
  const categoryGames = games.map((arr, index) => {
    return {
      categoryId: selection[index].categoryId,
      maxNrOfGames: selection[index].maxNrOfGames,
      games: arr,
    } as CategoryGames;
  });

  return categoryGames;
};
