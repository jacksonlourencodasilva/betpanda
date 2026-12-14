import { CasinoAdminLocaleSeo, CasinoGameInfo, CasinoGameLocaleSeo, CasinoLobbyCategory, CasinoSortedLobby, Jackpot } from "../http/protocol";
import { UserAction, UserActionTypes } from "../user/UserActions";
import { CasinoAction, CasinoActionTypes, GamesByPage, PageStudio } from "./CasinoActions";
import { ResolvedGameStyle } from "./enforcedGameStyle";

export enum ListMode {
  THUMBNAIL,
  DESCRIPTION,
}

export enum CasinoStatus {
  LOADING,
  DONE,
  ERROR,
  NONE,
}

export type StandaloneCategoryStatus = "idle" | "loading" | "done" | "notfound";

export interface CasinoAdminSeoState {
  locale?: string;
  status: CasinoStatus;
  data?: CasinoAdminLocaleSeo;
}

/** Only the last requested game and locale is kept; a game page shows one game at a time. */
export interface CasinoGameSeoState {
  gameId?: number;
  locale?: string;
  status: CasinoStatus;
  data?: CasinoGameLocaleSeo;
}

export interface CasinoState {
  lobby?: CasinoSortedLobby;
  /**
   * The enforced-style verdict resolved against the lobby currently in `lobby`, or null when nothing
   * is enforced. Stored rather than derived on read so every consumer sees the same sample of a flag
   * that can flip between lobby loads.
   */
  enforcedGameStyle?: ResolvedGameStyle | null;
  studiosInPage?: PageStudio[];
  selectedTabId?: number;
  selectedPageId?: number;
  previousSelectedPageId?: number;
  selectedCategoryId?: number;
  showAllStudios?: boolean;
  status?: CasinoStatus;
  mode?: ListMode;
  searchValue?: string;
  recentlyPlayedGamesByPage?: GamesByPage[];
  favouriteGamesByPage?: GamesByPage[];
  jackpots?: Jackpot[];
  selectedGames?: CasinoGameInfo[];
  pageSelected?: boolean;
  loadingSelectedGames?: boolean;
  bannerHeight?: number;
  isFilterActiveBonusGames?: boolean;
  selectedBonusOfferConfigId?: number;
  originalGames?: CasinoGameInfo[];
  /** True while `originalGames` came from the studio endpoint and not yet from the filtered lobby. */
  originalGamesProvisional?: boolean;
  /**
   * A category fetched by id because it is not placed in any lobby page and so never arrives with the
   * lobby tree. Kept outside `lobby.pages` so it can never leak into lobby, search or navigation.
   */
  standaloneCategory?: CasinoLobbyCategory;
  /** The id the standalone fetch is for — guards against a stale category rendering for another route. */
  standaloneCategoryId?: number;
  standaloneCategoryStatus?: StandaloneCategoryStatus;
  /** Admin-managed SEO for casino page tabs, for the locale it was requested in. */
  adminSeo?: CasinoAdminSeoState;
  /** Admin-managed SEO for the game page in view, for the game and locale it was requested for. */
  gameSeo?: CasinoGameSeoState;
}

const initialState: CasinoState = {
  loadingSelectedGames: false,
  selectedGames: [],
  status: CasinoStatus.NONE,
  studiosInPage: [],
  jackpots: [],
  showAllStudios: false,
  mode: ListMode.THUMBNAIL,
  searchValue: "",
  recentlyPlayedGamesByPage: [],
  favouriteGamesByPage: [],
  isFilterActiveBonusGames: false,
  originalGames: [],
  adminSeo: { status: CasinoStatus.NONE },
  gameSeo: { status: CasinoStatus.NONE },
};

/** A game SEO answer can land after the player moved to another game or locale; it then belongs to an abandoned request. */
const isCurrentGameSeoRequest = (state: CasinoState, request: { gameId: number; locale: string }): boolean =>
  request.gameId === state.gameSeo?.gameId && request.locale === state.gameSeo?.locale;

export function casinoReducer(state: CasinoState = initialState, action: CasinoAction | UserAction): CasinoState {
  switch (action.type) {
    case UserActionTypes.LOGIN_RESPONSE:
      return { ...state, selectedBonusOfferConfigId: undefined };
    case CasinoActionTypes.SET_SELECTED_GAMES:
      return { ...state, selectedGames: action.games, loadingSelectedGames: false };
    case CasinoActionTypes.SET_CASINO_TOP_BANNER_HEIGHT:
      return { ...state, bannerHeight: action.bannerHeight };
    case CasinoActionTypes.SELECT_FILTER:
      return { ...state, selectedCategoryId: undefined, loadingSelectedGames: true };
    case CasinoActionTypes.JACKPOTS_RESPONSE:
      return { ...state, jackpots: action.jackpots };
    case CasinoActionTypes.CLEAR_FILTERS:
      return { ...state, loadingSelectedGames: false, selectedGames: [], searchValue: "", selectedCategoryId: undefined };
    case CasinoActionTypes.SHOW_ALL_STUDIOS:
      return { ...state, showAllStudios: action.show };
    case CasinoActionTypes.SET_FAVOURITE_GAMES:
      return { ...state, favouriteGamesByPage: action.gamesByPage };
    case CasinoActionTypes.SET_PLAYED_GAMES:
      return { ...state, recentlyPlayedGamesByPage: action.gamesByPage };
    case CasinoActionTypes.GAMES_RESPONSE: {
      let selectedTab = 0;
      const page = action.lobby.pages?.find((p) => p.defaultPage);
      if (page?.tabs && page.tabs.length > 0) {
        selectedTab = page.tabs[0].id ?? 0;
      }
      return {
        ...state,
        lobby: action.lobby,
        enforcedGameStyle: action.enforcedGameStyle,
        status: CasinoStatus.DONE,
        selectedTabId: selectedTab,
        favouriteGamesByPage: action.favouritesByPage,
        recentlyPlayedGamesByPage: action.recentlyPlayedByPage,
      };
    }
    case CasinoActionTypes.GAMES_REQUEST:
      return { ...state, status: CasinoStatus.LOADING };
    case CasinoActionTypes.GAMES_ERROR:
      return { ...state, status: CasinoStatus.ERROR };
    case CasinoActionTypes.SELECT_TAB:
      return {
        ...state,
        selectedTabId: action.tabId,
        searchValue: "",
        selectedPageId: action.pageId,
        previousSelectedPageId: state.selectedPageId,
        selectedCategoryId: undefined,
        pageSelected: true,
      };
    case CasinoActionTypes.SELECT_CATEGORY:
      return { ...state, selectedCategoryId: action.catId, pageSelected: true };
    case CasinoActionTypes.SELECT_LIST_MODE:
      return { ...state, mode: action.mode };
    case CasinoActionTypes.UPDATE_SEARCH_VALUE:
      return { ...state, searchValue: action.value, selectedCategoryId: undefined };
    case CasinoActionTypes.SET_FILTER_ACTIVE_BONUS_GAMES:
      return { ...state, isFilterActiveBonusGames: action.isFilterActiveBonusGames };
    case CasinoActionTypes.SET_SELECTED_BONUS_OFFER_CONFIG_ID:
      return { ...state, selectedBonusOfferConfigId: action.selectedBonusOfferConfigId };
    case CasinoActionTypes.ADMIN_SEO_REQUEST:
      return { ...state, adminSeo: { locale: action.locale, status: CasinoStatus.LOADING } };
    case CasinoActionTypes.ADMIN_SEO_RESPONSE:
      // A response can land after the locale switched; it belongs to the abandoned request.
      if (action.locale !== state.adminSeo?.locale) {
        return state;
      }
      return { ...state, adminSeo: { locale: action.locale, status: CasinoStatus.DONE, data: action.adminSeo } };
    case CasinoActionTypes.ADMIN_SEO_ERROR:
      if (action.locale !== state.adminSeo?.locale) {
        return state;
      }
      return { ...state, adminSeo: { locale: action.locale, status: CasinoStatus.ERROR } };
    case CasinoActionTypes.GAME_SEO_REQUEST:
      return { ...state, gameSeo: { gameId: action.gameId, locale: action.locale, status: CasinoStatus.LOADING } };
    case CasinoActionTypes.GAME_SEO_RESPONSE:
      if (!isCurrentGameSeoRequest(state, action)) {
        return state;
      }
      return { ...state, gameSeo: { gameId: action.gameId, locale: action.locale, status: CasinoStatus.DONE, data: action.gameSeo } };
    case CasinoActionTypes.GAME_SEO_ERROR:
      if (!isCurrentGameSeoRequest(state, action)) {
        return state;
      }
      return { ...state, gameSeo: { gameId: action.gameId, locale: action.locale, status: CasinoStatus.ERROR } };
    case CasinoActionTypes.SET_ORIGINAL_GAMES:
      return { ...state, originalGames: action.originalGames, originalGamesProvisional: false };
    case CasinoActionTypes.SET_PROVISIONAL_ORIGINAL_GAMES:
      return { ...state, originalGames: action.originalGames, originalGamesProvisional: true };
    case CasinoActionTypes.STANDALONE_CATEGORY_REQUEST:
      return { ...state, standaloneCategoryStatus: "loading", standaloneCategoryId: action.categoryId, standaloneCategory: undefined };
    case CasinoActionTypes.STANDALONE_CATEGORY_RESPONSE:
      // A slow earlier fetch can settle after the view has moved on to another category; dropping it
      // keeps its games (or, below, its 404) from landing under the newer category's URL.
      if (action.category.id !== state.standaloneCategoryId) {
        return state;
      }
      return { ...state, standaloneCategory: action.category, standaloneCategoryStatus: "done" };
    case CasinoActionTypes.STANDALONE_CATEGORY_NOTFOUND:
      if (action.categoryId !== state.standaloneCategoryId) {
        return state;
      }
      return { ...state, standaloneCategoryStatus: "notfound", standaloneCategory: undefined };
    case CasinoActionTypes.STANDALONE_CATEGORY_RESET:
      return { ...state, standaloneCategory: undefined, standaloneCategoryId: undefined, standaloneCategoryStatus: undefined };
    default:
      return state;
  }
}
