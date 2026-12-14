import { Dispatch } from "redux";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import {
  CasinoCurrencies,
  CasinoGameInfo,
  CasinoGameLocaleSeo,
  CasinoGameTranslation,
  CasinoLobbyCategory,
  CasinoLobbyCategoryType,
  CasinoPage,
  CasinoAdminLocaleSeo,
  CasinoSortedLobby,
  CasinoStudio,
  GameOrder,
  GameTag,
  Jackpot,
} from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { AppState } from "../RootReducer";
import {
  CasinoStudioLink,
  CategoryGames,
  CategoryStudios,
  getCasinoState,
  includeGame,
  isSupportedCurrency,
  isSupportedPlatform,
  isGameAllowed,
  isGameAllowedByJurisdictions,
} from "../selectors/casino-selectors";
import { getCountry, getLoggedIn } from "../selectors/user-selectors";
import { CasinoStatus, ListMode } from "./CasinoReducer";
import { publishEnforcedTileAspect, ResolvedGameStyle, resolveEnforcedGameStyle } from "./enforcedGameStyle";

const isEffectivelySearching = (value: string | undefined): value is string => !!value && value.trim().length > 1;

export enum CasinoActionTypes {
  SELECT_TAB = "@casino/tab/select",
  GAMES_REQUEST = "@casino/games/request",
  GAMES_RESPONSE = "@casino/games/response",
  GAMES_ERROR = "@casino/games/error",
  SELECT_LIST_MODE = "@casino/list/mode",
  UPDATE_SEARCH_VALUE = "@casino/update/search",
  SET_PLAYED_GAMES = "@casino/set/games",
  SET_FAVOURITE_GAMES = "@casino/set/favourite",
  SET_SELECTED_GAMES = "@casino/select/games",
  SHOW_ALL_STUDIOS = "@casino/show/studios",
  CLEAR_FILTERS = "@casino/clear/filters",
  SELECT_MOBILE_PREVIEW = "@casino/select/mobile/preview",
  SELECT_CATEGORY = "@casino/select/category",
  JACKPOTS_RESPONSE = "@casino/jackpots/response",
  SET_CASINO_TOP_BANNER_HEIGHT = "@casino/banner/height",
  SET_FILTER_ACTIVE_BONUS_GAMES = "@casino/filter/active-bonus",
  SELECT_FILTER = "@casino/filter/select",
  SET_ORIGINAL_GAMES = "@casino/set/games/for/originals",
  SET_PROVISIONAL_ORIGINAL_GAMES = "@casino/set/games/for/originals/provisional",
  SET_SELECTED_BONUS_OFFER_CONFIG_ID = "@casino/bonus-offer/select",
  STANDALONE_CATEGORY_REQUEST = "@casino/standalone-category/request",
  STANDALONE_CATEGORY_RESPONSE = "@casino/standalone-category/response",
  STANDALONE_CATEGORY_NOTFOUND = "@casino/standalone-category/notfound",
  STANDALONE_CATEGORY_RESET = "@casino/standalone-category/reset",
  ADMIN_SEO_REQUEST = "@casino/admin-seo/request",
  ADMIN_SEO_RESPONSE = "@casino/admin-seo/response",
  ADMIN_SEO_ERROR = "@casino/admin-seo/error",
  GAME_SEO_REQUEST = "@casino/game-seo/request",
  GAME_SEO_RESPONSE = "@casino/game-seo/response",
  GAME_SEO_ERROR = "@casino/game-seo/error",
}

export interface GamesByPage {
  pageId: number;
  ids?: number[];
}
export type CasinoAction =
  | {
      type: CasinoActionTypes.GAMES_RESPONSE;
      lobby: CasinoSortedLobby;
      gamesInPage: PageGames[];
      favouritesByPage: GamesByPage[];
      recentlyPlayedByPage: GamesByPage[];
      enforcedGameStyle: ResolvedGameStyle | null;
    }
  | { type: CasinoActionTypes.SELECT_TAB; tabId?: number; pageId?: number }
  | { type: CasinoActionTypes.SELECT_CATEGORY; catId?: number }
  | { type: CasinoActionTypes.GAMES_ERROR; error: Error }
  | { type: CasinoActionTypes.GAMES_REQUEST }
  | { type: CasinoActionTypes.SELECT_LIST_MODE; mode: ListMode }
  | { type: CasinoActionTypes.UPDATE_SEARCH_VALUE; value: string }
  | { type: CasinoActionTypes.SET_PLAYED_GAMES; gamesByPage: GamesByPage[] }
  | { type: CasinoActionTypes.SET_FAVOURITE_GAMES; gamesByPage: GamesByPage[] }
  | { type: CasinoActionTypes.SHOW_ALL_STUDIOS; show: boolean }
  | { type: CasinoActionTypes.CLEAR_FILTERS }
  | { type: CasinoActionTypes.SET_SELECTED_GAMES; games: CasinoGameInfo[] }
  | { type: CasinoActionTypes.JACKPOTS_RESPONSE; jackpots: Jackpot[] }
  | { type: CasinoActionTypes.SET_CASINO_TOP_BANNER_HEIGHT; bannerHeight?: number }
  | { type: CasinoActionTypes.SET_FILTER_ACTIVE_BONUS_GAMES; isFilterActiveBonusGames: boolean }
  | { type: CasinoActionTypes.SELECT_FILTER }
  | { type: CasinoActionTypes.SET_ORIGINAL_GAMES; originalGames: CasinoGameInfo[] }
  | { type: CasinoActionTypes.SET_PROVISIONAL_ORIGINAL_GAMES; originalGames: CasinoGameInfo[] }
  | { type: CasinoActionTypes.SET_SELECTED_BONUS_OFFER_CONFIG_ID; selectedBonusOfferConfigId?: number }
  | { type: CasinoActionTypes.STANDALONE_CATEGORY_REQUEST; categoryId: number }
  | { type: CasinoActionTypes.STANDALONE_CATEGORY_RESPONSE; category: CasinoLobbyCategory }
  | { type: CasinoActionTypes.STANDALONE_CATEGORY_NOTFOUND; categoryId: number }
  | { type: CasinoActionTypes.STANDALONE_CATEGORY_RESET }
  | { type: CasinoActionTypes.ADMIN_SEO_REQUEST; locale: string }
  | { type: CasinoActionTypes.ADMIN_SEO_RESPONSE; locale: string; adminSeo: CasinoAdminLocaleSeo }
  | { type: CasinoActionTypes.ADMIN_SEO_ERROR; locale: string }
  | { type: CasinoActionTypes.GAME_SEO_REQUEST; gameId: number; locale: string }
  | { type: CasinoActionTypes.GAME_SEO_RESPONSE; gameId: number; locale: string; gameSeo: CasinoGameLocaleSeo }
  | { type: CasinoActionTypes.GAME_SEO_ERROR; gameId: number; locale: string };

export const setBannerHeight = (bannerHeight?: number) => ({ type: CasinoActionTypes.SET_CASINO_TOP_BANNER_HEIGHT, bannerHeight: bannerHeight });
export const showAllStudios = (show: boolean) => ({ type: CasinoActionTypes.SHOW_ALL_STUDIOS, show: show });

export const selectFilter = () => ({ type: CasinoActionTypes.SELECT_FILTER });

async function extractSelectedGames(
  studioIds: number[],
  tagIds: number[],
  searchValue: string,
  allGamesInPage: CasinoGameInfo[],
  studios: CasinoStudio[],
  country?: string,
  currencies?: CasinoCurrencies[],
  activeCurrency?: string,
  loggedIn?: boolean,
  hideRestricted?: boolean,
) {
  // Pre-build a studioId -> studio map once so includeGame can be called with a 0-or-1
  // length studios array (O(1) lookup) instead of scanning the full studios array per game.
  // Forward iteration with "set if absent" preserves the existing find()-based first-match-wins
  // semantics if the input array happens to contain duplicate ids.
  const studioById = new Map<number, CasinoStudio>();
  for (let i = 0; i < studios.length; i++) {
    const s = studios[i];
    if (s?.id != null && !studioById.has(s.id)) {
      studioById.set(s.id, s);
    }
  }

  const hasSearch = isEffectivelySearching(searchValue);
  const lowerSearch = hasSearch ? searchValue.toLocaleLowerCase() : "";
  const hasStudioFilter = !!studioIds && studioIds.length > 0;
  const studioIdSet = hasStudioFilter ? new Set<number>(studioIds) : null;
  const hasTagFilter = !!tagIds && tagIds.length > 0;
  const tagIdSet = hasTagFilter ? new Set<number>(tagIds) : null;
  const currenciesArr = currencies ?? [];

  // Callers must pass at least one of: a non-empty `searchValue`, a non-empty
  // `studioIds`, or a non-empty `tagIds`. The two call sites (`updateSearchValue`'s
  // short-circuit and `fetchGamesByStudioId`'s `[studioId]` argument) guarantee this.
  // The guard is a safety net preserving the pre-refactor ABI in case a future
  // caller forgets — without it the all-empty input would run `includeGame` on every
  // game, silently changing the helper's contract.
  if (!hasSearch && !hasStudioFilter && !hasTagFilter) {
    return allGamesInPage;
  }

  const chunks = splitToChunks(allGamesInPage, 200);

  const promises: Promise<CasinoGameInfo[]>[] = chunks.map((games: CasinoGameInfo[]) => {
    return doInNewEvent(() => {
      const out: CasinoGameInfo[] = [];
      for (let i = 0; i < games.length; i++) {
        const g = games[i];

        // Name (search) check
        if (hasSearch) {
          if (!g.name || g.name.toLocaleLowerCase().indexOf(lowerSearch) === -1) {
            continue;
          }
        }

        // Studio (provider) check
        if (studioIdSet && (g.studioId == null || !studioIdSet.has(g.studioId))) {
          continue;
        }

        // Tag check
        if (tagIdSet) {
          const tags = g.gameTags;
          if (!tags || tags.length === 0) {
            continue;
          }
          let tagMatch = false;
          for (let t = 0; t < tags.length; t++) {
            if (tagIdSet.has(tags[t])) {
              tagMatch = true;
              break;
            }
          }
          if (!tagMatch) {
            continue;
          }
        }

        // Resolve studio once and pass to includeGame as a 0-or-1-length array so the
        // find() inside includeGame is O(1). Signature of includeGame is unchanged.
        const studio = g.studioId != null ? studioById.get(g.studioId) : undefined;
        const studioArg: CasinoStudio[] = studio ? [studio] : [];
        if (!includeGame(g, studioArg, country, currenciesArr, activeCurrency, loggedIn, hideRestricted)) {
          continue;
        }

        out.push(g);
      }
      return out;
    });
  });

  const resultChunks = await Promise.all(promises);

  return resultChunks.flat(1);
}

function getGamesByPage(state: AppState, pageId: number): CasinoGameInfo[] {
  const currentPage = state.casino.lobby?.pages?.find((p) => p.id == pageId);
  const flat = currentPage?.games ?? [];
  return flat.map((id) => state.casino.lobby?.games?.["" + id] ?? {});
}
function getStudiosByPage(state: AppState, pageId: number): CasinoStudio[] {
  const currentPage = state.casino.lobby?.pages?.find((p) => p.id == pageId);
  const flat = currentPage?.studios ?? [];
  const studios: CasinoStudio[] = [];
  flat.map((id) => {
    const studio = state.casino.lobby?.studios?.["" + id];
    if (studio) {
      studios.push(studio);
    }
  });
  return studios;
}
export async function selectGamesByFilter(state: AppState, studioIds: number[], tags: number[], search?: string, currentPageId?: number) {
  let games: CasinoGameInfo[] = Object.values(state.casino.lobby?.games ?? {});
  let studios: CasinoStudio[] = Object.values(state.casino.lobby?.studios ?? {});
  let hideRestricted = true;
  if (currentPageId) {
    games = getGamesByPage(state, currentPageId);
    studios = getStudiosByPage(state, currentPageId);
    hideRestricted = state.casino.lobby?.pages?.find((p) => p.id == currentPageId)?.hideCountryRestrictedGames ?? true;
  }
  const country = getCountry(state);
  const currencies = getCasinoState(state).lobby?.currencies ?? [];
  const loggedIn = getLoggedIn(state);

  // Skip currency filtering for explicit user filters (provider/tag/search/studio view).
  // The lobby's per-studio currency list reflects only natively-supported currencies and
  // does not account for the integration's currency exchange path — so games the user can
  // actually launch (e.g. Nucleus + BTC, exchanged to mBTC at launch) would otherwise be
  // hidden. Game launch enforces real playability.
  const extracted = await extractSelectedGames(studioIds, tags ?? [], search ?? "", games, studios, country, currencies, undefined, loggedIn, hideRestricted);

  return extracted;
}

export const clearFilters = () => ({ type: CasinoActionTypes.CLEAR_FILTERS });

export const updateSearchValue = (value: string, currentPageId?: number, studioIds: number[] = [], tags: number[] = []) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: CasinoActionTypes.UPDATE_SEARCH_VALUE, value: value });

    // Short-circuit: when search is effectively empty AND no other filters are active,
    // skip the heavy walk over the full lobby — the result is always an empty selection.
    // The heavy path must still run whenever provider/tag filters are active because
    // updateSearchValue is also invoked from filter changes (see LobbySearch.ts).
    const isSearchEmpty = !isEffectivelySearching(value);
    if (isSearchEmpty && studioIds.length === 0 && tags.length === 0) {
      dispatch({ type: CasinoActionTypes.SET_SELECTED_GAMES, games: [] });
      return;
    }

    const state = getState();
    let games = await selectGamesByFilter(state, studioIds, tags, value, currentPageId);
    const jurisdictionId = getState().settings.jurisdictionId;
    games = games.filter((game) => isGameAllowedByJurisdictions(game, jurisdictionId ?? ""));
    dispatch({ type: CasinoActionTypes.SET_SELECTED_GAMES, games: games });
  };
};

export const selectTab = (tabId?: number, pageId?: number) => {
  return (dispatch: Dispatch, getState: () => AppState) => {
    if (!pageId) {
      pageId = getState().casino.lobby?.pages?.find((p) => p.defaultPage)?.id;
    }
    if (!tabId) {
      const page = getState().casino?.lobby?.pages?.find((p) => p.id == pageId);
      tabId = page?.tabs?.[0].id ?? undefined;
    }

    return dispatch({ type: CasinoActionTypes.SELECT_TAB, tabId: tabId, pageId: pageId });
  };
};

export const selectCategory = (catId?: number) => {
  return { type: CasinoActionTypes.SELECT_CATEGORY, catId: catId };
};

export const setIsFilterActiveBonusGames = (isFilterActiveBonusGames: boolean) => ({
  type: CasinoActionTypes.SET_FILTER_ACTIVE_BONUS_GAMES,
  isFilterActiveBonusGames,
});

// Records the offer the player asked to see games for, so an offered (not-yet-active)
// bonus can drive the casino bonus-games surface the same way an active bonus does.
export const setSelectedBonusOfferConfigId = (selectedBonusOfferConfigId?: number): CasinoAction => ({
  type: CasinoActionTypes.SET_SELECTED_BONUS_OFFER_CONFIG_ID,
  selectedBonusOfferConfigId,
});

const RECENTLY_PLAYED_GAMES_KEY = "recentlyPlayedGames";
const FAVOURITE_GAMES_KEY = "favouriteGames";
const NO_GAMES_IN_RECENTLY_PLAYED = 6;

const getPageOrDefault = (pageId: number | undefined, pages: CasinoPage[]): CasinoPage | null => {
  const pageWithId = pages?.find((p) => p.id === pageId);
  if (pageWithId) {
    return pageWithId;
  }

  const defaultPage = pages?.find((p) => p.defaultPage);
  if (defaultPage) {
    return defaultPage;
  }

  return null;
};

function addGameIdToPageOrLast(pageId: number, gameId: number, gamePages: GamesByPage[]) {
  const updatedPages = [...gamePages];
  let updatedIds: number[] = [];

  for (let i = 0; i < updatedPages.length; i++) {
    const isEndOfArray = i === updatedPages.length - 1;
    const isPageToUpdate = updatedPages[i].pageId === pageId;

    if (isEndOfArray && !isPageToUpdate) {
      updatedIds = [gameId];

      updatedPages.push({
        pageId: pageId,
        ids: updatedIds,
      });
    }

    if (!isPageToUpdate) continue;

    updatedIds = [
      gameId,
      // If they game is already in the list, we want to show it first
      ...(updatedPages[i].ids?.filter((id) => id !== gameId) ?? []),
    ];
    updatedIds = updatedIds.slice(0, Math.min(NO_GAMES_IN_RECENTLY_PLAYED, updatedIds.length || 1));

    updatedPages[i] = {
      ...updatedPages[i],
      ids: updatedIds,
    };
    break;
  }

  return {
    updatedPages,
    updatedIds,
  };
}

export const addPlayedGame = (game: CasinoGameInfo, pageId?: number) => {
  return (dispatch: Dispatch, getState: () => AppState) => {
    const { recentlyPlayedGamesByPage = [], lobby = {} } = getState().casino;
    const pageToUpdate = getPageOrDefault(pageId, lobby.pages ?? []);

    if (!pageToUpdate) {
      return;
    }

    const { updatedPages, updatedIds } = addGameIdToPageOrLast(pageToUpdate?.id ?? -1, game?.id ?? -1, recentlyPlayedGamesByPage);

    dispatch({
      type: CasinoActionTypes.SET_PLAYED_GAMES,
      gamesByPage: updatedPages,
    });
    localStorage.setItem(RECENTLY_PLAYED_GAMES_KEY + (pageToUpdate.defaultPage ? "" : "-p-" + pageId), JSON.stringify(updatedIds));
  };
};

export const toggleFavouriteGame = (game: CasinoGameInfo, pageId?: number) => {
  return (dispatch: Dispatch, getState: () => AppState) => {
    let gamesByPage = getState().casino?.favouriteGamesByPage ?? [];

    gamesByPage = gamesByPage.concat();
    let pageById = getState().casino.lobby?.pages?.find((p) => p.id == pageId);
    if (!pageById) {
      pageById = getState().casino.lobby?.pages?.find((p) => p.defaultPage == true);
    }

    if (pageById) {
      pageId = pageById.id ?? -1;

      let index = gamesByPage.findIndex((gbp) => gbp.pageId == pageId);
      if (index < 0) {
        gamesByPage.push({ pageId: pageId, ids: [] });
        index = gamesByPage.length - 1;
      }

      const games = gamesByPage.find((g) => g.pageId == pageId)?.ids ?? [];
      let update = games.filter((g) => g != game.id);
      if (games.length == update.length) {
        update = update.concat([game?.id ?? -1]);
      }

      gamesByPage[index] = {
        pageId: pageId,
        ids: update,
      };

      dispatch({ type: CasinoActionTypes.SET_FAVOURITE_GAMES, gamesByPage: gamesByPage });
      localStorage.setItem(FAVOURITE_GAMES_KEY + (pageById.defaultPage ? "" : "-p-" + pageId), JSON.stringify(update));
    }
  };
};

export interface RecentlyAndFavourites {
  recently: GamesByPage[];
  favourites: GamesByPage[];
}
export const loadRecentlyPlayedAndFavourites = (pages: CasinoPage[]): RecentlyAndFavourites => {
  const recently = loadRecentlyPlayedGames(pages);
  const favourites = loadFavouriteGames(pages);

  return {
    recently: recently,
    favourites: favourites,
  };
};
export const loadRecentlyPlayedGames = (pages: CasinoPage[]): GamesByPage[] => {
  try {
    const gameIdsPerPage: GamesByPage[] = pages
      .filter((p) => !p.defaultPage)
      .map((p) => {
        try {
          const pageFav = localStorage.getItem(RECENTLY_PLAYED_GAMES_KEY + "-p-" + p.id);
          if (pageFav && p.id) {
            return { pageId: p.id, games: [], ids: JSON.parse(pageFav) as number[] };
          }
        } catch (e) {
          e;
        }
        return { pageId: -1, games: [], ids: [] };
      });

    const defaultPage = pages.find((p) => p.defaultPage == true);
    if (defaultPage) {
      let gameIds: number[] = [];
      try {
        const games = localStorage.getItem(RECENTLY_PLAYED_GAMES_KEY);
        if (games && games.length > 0) {
          gameIds = JSON.parse(games);
        } else {
          gameIds = [];
        }
      } catch (e) {
        gameIds = [];
      }

      gameIdsPerPage.push({ pageId: defaultPage.id ?? -1, ids: gameIds });
    }

    return gameIdsPerPage;
  } catch (e) {
    e;
  }

  return [];
};
export const loadFavouriteGames = (pages: CasinoPage[]): GamesByPage[] => {
  try {
    const gameIdsPerPage: GamesByPage[] = pages
      .filter((p) => !p.defaultPage)
      .map((p) => {
        try {
          const pageFav = localStorage.getItem(FAVOURITE_GAMES_KEY + "-p-" + p.id);
          if (pageFav && p.id) {
            return { pageId: p.id, games: [], ids: JSON.parse(pageFav) as number[] };
          }
        } catch (e) {
          e;
        }
        return { pageId: -1, games: [], ids: [] };
      });
    const defaultPage = pages.find((p) => p.defaultPage == true);
    if (defaultPage) {
      const favourites = localStorage.getItem(FAVOURITE_GAMES_KEY);
      let gameIds: number[] = [];
      if (favourites) {
        gameIds = JSON.parse(favourites);
      }
      gameIdsPerPage.push({ pageId: defaultPage.id ?? -1, ids: gameIds });
    }

    return gameIdsPerPage;
  } catch (e) {
    e;
  }

  return [];
};
export const requestGames = () => ({ type: CasinoActionTypes.GAMES_REQUEST });
export const gamesResponse = (lobby: CasinoSortedLobby, favourites: GamesByPage[], recently: GamesByPage[], enforcedGameStyle: ResolvedGameStyle | null) => ({
  type: CasinoActionTypes.GAMES_RESPONSE,
  lobby: lobby,
  favouritesByPage: favourites,
  recentlyPlayedByPage: recently,
  enforcedGameStyle: enforcedGameStyle,
});
export const gamesError = (error: Error) => ({ type: CasinoActionTypes.GAMES_ERROR, error: error });
export const selectListMode = (mode: ListMode) => ({ type: CasinoActionTypes.SELECT_LIST_MODE, mode: mode });

export interface PageGames {
  id?: number;
  games?: CasinoGameInfo[];
}
export interface CategoriesByPage {
  id?: number;
  studioIds?: number[];
  categories?: CategoryGames[];
  tags?: GameTag[];
  studios?: CasinoStudio[];
  restrictedStudios?: CasinoStudio[];
  categoryStudios?: CategoryStudios[];
  availableFavourites?: CasinoGameInfo[];
  availableRecently?: CasinoGameInfo[];
}
export interface PageStudio {
  id?: number;
  studios?: number[];
}
export const getStudiosPerPage = (pageGames: CategoriesByPage[]): PageStudio[] => {
  return pageGames.map((pg) => {
    return {
      id: pg.id,
      studios: pg.studioIds,
    };
  });
};

export function isGameAvailable(g: CasinoGameInfo, currencies: CasinoCurrencies[], activeCurrency: string | undefined, loggedIn: boolean | undefined) {
  if (!isSupportedPlatform(g)) {
    return false;
  }
  if (!isSupportedCurrency(g, currencies, activeCurrency, loggedIn)) {
    return false;
  }

  return true;
}

export function extractStudios(c: CasinoLobbyCategory, studios: CasinoStudio[], games?: CasinoGameInfo[]) {
  const studiosFromIds = c.studioIds?.filter((sId) => !!studios.find((s) => s.id === sId));
  const filteredStudios: CasinoStudioLink[] =
    studiosFromIds?.map((sId) => {
      return { studio: studios.find((s) => s.id === sId) ?? {} };
    }) ?? [];

  const studiosFromGames =
    games?.map((g) => {
      const s: CasinoStudioLink = {
        studio: studios.find((s) => s.id == g.studioId),
        game: g,
      };
      return s;
    }) ?? [];

  return filteredStudios.concat(studiosFromGames);
}

export const doInNewEvent = async <E>(fn: () => E): Promise<E> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const res: E = fn();
        resolve(res);
      } catch (e) {
        reject(e);
      }
    }, 0);
  });
};

function splitToChunks(games: CasinoGameInfo[], itemsPerChunk: number) {
  const slices = games.reduce<CasinoGameInfo[][]>((resultArray, item, index) => {
    const chunkIndex = Math.floor(index / itemsPerChunk);

    if (!resultArray[chunkIndex]) {
      resultArray[chunkIndex] = []; // start a new chunk
    }

    resultArray[chunkIndex].push(item);

    return resultArray;
  }, []);
  return slices;
}

/**
 * Polled in the background: on a failed request the last jackpot list stays in state and the next poll
 * retries. Letting the rejection escape would report every failed poll of an open tab as a JS error.
 */
export const fetchJackpots = () => {
  return async (dispatch: Dispatch) => {
    const jackpotList = await getContainer()
      .getCasinoService()
      .getJackpots()
      .catch(() => undefined);
    if (jackpotList) {
      dispatch({ type: CasinoActionTypes.JACKPOTS_RESPONSE, jackpots: jackpotList.jackpots ?? [] });
    }
  };
};

export const standaloneCategoryRequest = (categoryId: number): CasinoAction => ({ type: CasinoActionTypes.STANDALONE_CATEGORY_REQUEST, categoryId });
export const standaloneCategoryResponse = (category: CasinoLobbyCategory): CasinoAction => ({
  type: CasinoActionTypes.STANDALONE_CATEGORY_RESPONSE,
  category,
});
export const standaloneCategoryNotFound = (categoryId: number): CasinoAction => ({ type: CasinoActionTypes.STANDALONE_CATEGORY_NOTFOUND, categoryId });
export const standaloneCategoryReset = (): CasinoAction => ({ type: CasinoActionTypes.STANDALONE_CATEGORY_RESET });

// A category the operator serves but has not placed in any lobby page is absent from the downloaded
// lobby tree, so it is fetched on demand by its id. The games it expands to already live in the full
// lobby game map, so only the category node itself is missing.
export const loadStandaloneCategory = (categoryId: number) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    const { standaloneCategoryId, standaloneCategoryStatus } = getState().casino;
    // "notfound" is not guarded: a transient failure is mapped to not-found, so a later visit must be
    // able to retry. The view resets the standalone state on unmount, which is what makes it retry.
    if (standaloneCategoryId === categoryId && (standaloneCategoryStatus === "loading" || standaloneCategoryStatus === "done")) {
      return;
    }
    dispatch(standaloneCategoryRequest(categoryId));
    try {
      const category = await getContainer().getCasinoService().getCategory(categoryId);
      dispatch(standaloneCategoryResponse(category));
    } catch (error) {
      // A transient failure is indistinguishable here from a genuine 404, so both land on the
      // not-found view; log so a backend/network blip behind an unexpected 404 stays diagnosable.
      console.warn(`Failed to load standalone casino category ${categoryId}`, error);
      dispatch(standaloneCategoryNotFound(categoryId));
    }
  };
};

/**
 * Loads the admin-managed SEO for casino page tabs and categories in one locale. A failure is recorded in
 * state rather than thrown, so the page falls back to its default SEO.
 */
export const fetchCasinoAdminSeo = (locale: string): ((dispatch: Dispatch, getState: () => AppState) => Promise<void>) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    const adminSeo = getState().casino.adminSeo;
    const alreadyRequested = adminSeo?.locale === locale && (adminSeo.status === CasinoStatus.LOADING || adminSeo.status === CasinoStatus.DONE);
    if (alreadyRequested) {
      return;
    }
    const requestAction: CasinoAction = { type: CasinoActionTypes.ADMIN_SEO_REQUEST, locale };
    dispatch(requestAction);
    try {
      const response = await getContainer().getCasinoService().getCasinoAdminSeo(locale);
      const responseAction: CasinoAction = { type: CasinoActionTypes.ADMIN_SEO_RESPONSE, locale, adminSeo: response };
      dispatch(responseAction);
    } catch {
      const errorAction: CasinoAction = { type: CasinoActionTypes.ADMIN_SEO_ERROR, locale };
      dispatch(errorAction);
    }
  };
};

/**
 * Loads the admin-managed SEO for one game in one locale. A failure is recorded in state rather
 * than thrown, so the game page keeps its generated defaults.
 */
export const fetchCasinoGameSeo = (gameId: number, locale: string): ((dispatch: Dispatch, getState: () => AppState) => Promise<void>) => {
  return async (dispatch: Dispatch, getState: () => AppState): Promise<void> => {
    const gameSeo = getState().casino.gameSeo;
    const alreadyRequested =
      gameSeo?.gameId === gameId && gameSeo.locale === locale && (gameSeo.status === CasinoStatus.LOADING || gameSeo.status === CasinoStatus.DONE);
    if (alreadyRequested) {
      return;
    }
    const requestAction: CasinoAction = { type: CasinoActionTypes.GAME_SEO_REQUEST, gameId, locale };
    dispatch(requestAction);
    try {
      const response = await getContainer().getCasinoService().getCasinoGameSeo(gameId, locale);
      const responseAction: CasinoAction = { type: CasinoActionTypes.GAME_SEO_RESPONSE, gameId, locale, gameSeo: response };
      dispatch(responseAction);
    } catch {
      const errorAction: CasinoAction = { type: CasinoActionTypes.GAME_SEO_ERROR, gameId, locale };
      dispatch(errorAction);
    }
  };
};

export const loadCasinoGames = () => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    const state = getState();
    const status = state.casino.status;
    if (status != CasinoStatus.DONE && status != CasinoStatus.LOADING) {
      dispatch(requestGames());
      try {
        const lobby = await getContainer().getCasinoService().getSortedLobby();
        let contentCategoryKeys: string[] =
          lobby.pages
            ?.flatMap((p) => p.tabs)
            .flatMap((t) => t?.categories)
            .map((c) => c?.contentKey as string)
            .filter((ck) => ck) ?? [];
        contentCategoryKeys = Array.from(new Set(contentCategoryKeys));
        if (!getContainer().getStrapiClient().isEnabled()) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await dispatch(fetchAndParseContent(ContentModelName.GAMELISTSECTION, undefined, true, contentCategoryKeys) as any);
        }
        const loaded = loadRecentlyPlayedAndFavourites(lobby.pages ?? []);
        dispatchLobbyUpdate(dispatch, lobby, loaded);
      } catch (e) {
        dispatch(gamesError(e as Error));
      }
    }
  };
};

export function dispatchLobbyUpdate(dispatch: Dispatch, lobby: CasinoSortedLobby, recently: RecentlyAndFavourites): void {
  // The one sample of the enforced-style verdict per lobby load. It rides into the store with the
  // payload it was resolved against, so the stylesheet, the restyled games and the components all
  // act on the same verdict even if the flag flips a moment later.
  const enforced = resolveEnforcedGameStyle(lobby.images);
  // The ratio has to reach the stylesheet before the payload reaches the store, or the first tiles
  // mount and measure themselves against the un-enforced ratio.
  publishEnforcedTileAspect(enforced);
  dispatch(gamesResponse(applyEnforcedGameStyle(lobby, enforced), recently.favourites, recently.recently, enforced));
}
function hasId(id?: number, ids?: number[]) {
  if (!id || !ids) {
    return false;
  }
  return ids.some((i) => i == id);
}
function toNumber(d: number | Date | undefined): number {
  if (typeof d == "number") {
    return d as number;
  } else if (typeof d == "object" && d !== null) {
    return d.getTime?.() ?? 0;
  }
  return 0;
}
function sortByManualGames(a: CasinoGameInfo, b: CasinoGameInfo, cat: CasinoLobbyCategory) {
  if (cat.games && cat.games.length > 0 && typeof a.id != "undefined" && typeof b.id != "undefined") {
    const aIndex = cat.games.indexOf(a.id);
    const bIndex = cat.games.indexOf(b.id);
    if (aIndex < 0 && bIndex >= 0) {
      return -1;
    } else if (aIndex >= 0 && bIndex < 0) {
      return 1;
    } else if (aIndex >= 0 && bIndex >= 0) {
      return bIndex - aIndex;
    } else {
      return Number.MAX_SAFE_INTEGER;
    }
  } else {
    return Number.MAX_SAFE_INTEGER;
  }
}

function isGameInCategory(cat: CasinoLobbyCategory, mobile: boolean | undefined, g: CasinoGameInfo) {
  const matchAll = cat.matchAllSelectedTags;

  if (mobile && (!g.mobileExternalId || g.mobileExternalId.length == 0)) {
    return false;
  } else if (!mobile && (!g.externalId || g.externalId.length == 0)) {
    return false;
  }

  if (cat.games && cat.games.length > 0) {
    if (cat.games.some((id) => id == g.id)) {
      return true;
    }
  }
  if (cat.categoryType == CasinoLobbyCategoryType.STUDIO_SELECTION || cat.categoryType == CasinoLobbyCategoryType.CONTENT) {
    return false;
  }

  //if studio id's are present then we need to match on it
  let studioMatch = false;
  if (cat.studioIds && cat.studioIds.length > 0) {
    const hasStudio = cat.studioIds.find((id) => id === g.studioId);
    if (!hasStudio) {
      return false;
    } else {
      studioMatch = true;
    }
  }

  if (cat.tags && cat.tags.length > 0) {
    if (matchAll) {
      if (cat.tags.every((t) => hasId(t, g.gameTags))) {
        return true;
      }
    } else {
      if (g.gameTags && g.gameTags.some((t) => hasId(t, cat.tags))) {
        return true;
      }
    }
  }
  if (cat.gameTypes && cat.gameTypes.length > 0) {
    if (g.gameType && cat.gameTypes.some((type) => type == g.gameType)) {
      return true;
    }
  }

  // we need a match for type or tag as well as studio match,
  // if tags or types are empty it is considered as a match
  const hasTypes = (cat.gameTypes ?? []).length > 0;
  const hasTags = (cat.tags ?? []).length > 0;
  if (studioMatch == true && !hasTypes && !hasTags) {
    return true;
  }

  return false;
}

export function gameInPage(g: CasinoGameInfo, p?: CasinoPage, mobile?: boolean): boolean {
  if (!p) {
    return true;
  }
  const res = !!p.tabs?.find((t) => {
    return (t.categories ?? []).find((cat: CasinoLobbyCategory) => {
      return isGameInCategory(cat, mobile, g);
    });
  });

  return res;
}

function sortGamesForCategory(cat: CasinoLobbyCategory, games: CasinoGameInfo[]) {
  if (cat.gameOrder == GameOrder.ALPHABETICAL) {
    games.sort((a, b) => {
      const manual = sortByManualGames(a, b, cat);
      if (manual == Number.MAX_SAFE_INTEGER) {
        const res = (a.name ?? "").localeCompare(b.name ?? "");
        return res;
      } else {
        return -manual;
      }
    });
  } else if (cat.gameOrder == GameOrder.RELEASE_DATE) {
    games.sort((a, b) => {
      const manual = sortByManualGames(a, b, cat);
      if (manual == Number.MAX_SAFE_INTEGER) {
        const res = -(toNumber(a.releaseDate) - toNumber(b.releaseDate));
        return res;
      } else {
        return -manual;
      }
    });
  } else {
    //the default game order received from the backend is popularity
    games.sort((a, b) => {
      const res = sortByManualGames(a, b, cat);
      return res == Number.MAX_SAFE_INTEGER ? 0 : -res;
    });
  }
}

export function extractGamesByCategory(categories: CasinoLobbyCategory[], games: CasinoGameInfo[], mobile: boolean): CasinoGameInfo[][] {
  return categories.map((cat: CasinoLobbyCategory) => {
    const filteredGames = games.filter((g) => isGameInCategory(cat, mobile, g));
    sortGamesForCategory(cat, filteredGames);
    return filteredGames;
  });
}
export const generateImgUrl = (game: string, studio: string, template: string) => {
  return template
    .replace(/\$studioname/g, encodeURIComponent(studio).replace(/'/g, "%27"))
    .replace(/\$studio/g, studio.replace(/[^a-z0-9]/gi, "").toLowerCase())
    .replace(/\$game/g, game.replace(/[^a-z0-9]/gi, "").toLowerCase());
};

export const getStudio = (studio: { [index: string]: CasinoStudio }, id: number): string => {
  return Object.values(studio).find((v) => v.id == id)?.name as string;
};

const imageUrlForVariant = (
  studios: { [index: string]: CasinoStudio },
  game: CasinoGameInfo,
  template: string | undefined,
  variant: string,
): string | undefined => {
  // Both parts of the url are derived from names, so a game missing either has no url in this
  // variant — indistinguishable, for rendering purposes, from not offering the variant at all. The
  // studio lookup misses for a game whose studio is absent from the lobby, a category can name a
  // variant the operator publishes no url template for, and both paths treat every such miss as
  // "no url" rather than letting the name substitution throw. One caller is the lobby thunk, where
  // a throw blanks the whole casino into an error state; the other is a category row's render,
  // which catches nothing at all. One orphan game must not take out either.
  const studioName = game.studioId == null ? undefined : getStudio(studios, game.studioId);
  if (!template || !game.imageVariants?.includes(variant) || !game.name || !studioName) {
    return undefined;
  }
  return generateImgUrl(game.name, studioName, template);
};

const withoutTranslatedImageUrls = (translations?: CasinoGameTranslation[]): CasinoGameTranslation[] | undefined =>
  translations?.map((translation) => ({ ...translation, imageUrl: undefined }));

/**
 * The per-category path, where the variant is a preference for one row: a game with no image in the
 * requested variant stays on whatever image it already had.
 */
export const updateGamesWithImageUrl = (
  studios: { [index: string]: CasinoStudio },
  games: CasinoGameInfo[],
  template: string | undefined,
  variant: string,
): CasinoGameInfo[] =>
  games?.map((game) => {
    const imageUrl = imageUrlForVariant(studios, game, template, variant);
    return imageUrl ? { ...game, imageUrl } : game;
  });

/**
 * The enforced-style path: a game with no image in the requested variant is blanked so the tile
 * falls back to a placeholder, and its translated image urls are dropped either way — a translated
 * url wins over `imageUrl` at render time, so leaving one would reinstate an image in a style the
 * operator has ruled out.
 */
export const enforceGameImageUrl = (
  studios: { [index: string]: CasinoStudio },
  game: CasinoGameInfo,
  template: string | undefined,
  variant: string,
): CasinoGameInfo => ({
  ...game,
  imageUrl: imageUrlForVariant(studios, game, template, variant),
  translations: withoutTranslatedImageUrls(game.translations),
});

/**
 * Re-points every game in the lobby at the operator-enforced style, so surfaces that never had a
 * per-category variant to read — search, favourites, recently played, the profile modal — show the
 * same style as a category row. Returns the lobby untouched when no style is enforced.
 */
export const applyEnforcedGameStyle = (lobby: CasinoSortedLobby, enforced: ResolvedGameStyle | null): CasinoSortedLobby => {
  if (!enforced || !lobby.games) {
    return lobby;
  }
  const studios = lobby.studios ?? {};
  // Each entry keeps its own key rather than one rebuilt from the game: the map is keyed by game id,
  // and re-deriving the keys would silently re-key any entry whose id disagreed with its key.
  return {
    ...lobby,
    games: Object.fromEntries(
      Object.entries(lobby.games).map(([key, game]) => {
        return [key, enforceGameImageUrl(studios, game, enforced.template, enforced.style)] as const;
      }),
    ),
  };
};
export const getStudioByName = (studios: { [index: string]: CasinoStudio }, name: string): CasinoStudio | undefined => {
  // Iterate through the values (CasinoStudio objects) of the studios object.

  for (const studio of Object.values(studios)) {
    // Check if the current studio's name matches the provided name.
    if (studio.name === name) {
      // If a match is found, return the CasinoStudio object.
      return studio;
    }
  }
  // If the loop completes without finding a match, return undefined.
  return undefined;
};
// Added action creator for setting games by studio
export const setGamesByStudio = (games: CasinoGameInfo[]) => ({
  type: CasinoActionTypes.SET_ORIGINAL_GAMES,
  originalGames: games,
});

/** The Originals studio is named by the operator's client manifest. */
export const getOriginalsStudioName = (clientManifest?: string): string | undefined => {
  if (!clientManifest) return undefined;
  try {
    const name = JSON.parse(clientManifest)?.name;
    return typeof name === "string" && name ? name : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Fills the Originals list from the studio's own small endpoint while the full lobby is still loading,
 * so an Originals page can launch and mount without waiting for it. It applies the same country and
 * jurisdiction rules as the lobby-derived list, so a restricted player does not see a game the lobby
 * would hide. The list is marked provisional because it skips the lobby's currency and page filters:
 * it is replaced by the lobby-derived list once that arrives, and it never overwrites a list that is
 * already there.
 */
export const fetchProvisionalOriginalGames = (studioName: string) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    const isSettled = () => {
      const casino = getState().casino;
      return !!casino.lobby?.studios || (casino.originalGames?.length ?? 0) > 0;
    };
    if (isSettled()) return;
    try {
      const { studios, games } = await getContainer().getCasinoService().getStudioGames(studioName);
      if (isSettled() || !games?.length) return;
      const state = getState();
      const jurisdictionId = state.settings.jurisdictionId ?? "";
      const country = getCountry(state);
      const studioById = new Map((studios ?? []).map((studio) => [studio.id, studio]));
      dispatch({
        type: CasinoActionTypes.SET_PROVISIONAL_ORIGINAL_GAMES,
        originalGames: games.filter(
          (game) => isGameAllowed(game, studioById.get(game.studioId), country) && isGameAllowedByJurisdictions(game, jurisdictionId),
        ),
      });
    } catch {
      // The lobby path still resolves the list; this one only gets there sooner.
    }
  };
};

export const fetchGamesByStudioId = (studioId: number, currentPageId?: number) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    try {
      const state = getState();
      const games = await selectGamesByFilter(state, [studioId], [], undefined, currentPageId);
      const jurisdictionId = state.settings.jurisdictionId;
      const filteredGames = games.filter((game) => isGameAllowedByJurisdictions(game, jurisdictionId ?? ""));

      dispatch(setGamesByStudio(filteredGames));
    } catch (error) {
      dispatch(setGamesByStudio([])); // Dispatch an empty array on error
      return []; // Return an empty array on error
    }
  };
};
