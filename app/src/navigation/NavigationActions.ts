import { Dispatch } from "redux";
import { CasinoGameInfo, MenuPosition } from "../http/protocol";
import type { AppState } from "../RootReducer";

/** Viewport width at or above which a FIXED-position side menu renders as a docked rail instead of an overlay. */
export const SIDE_MENU_DOCKED_BREAKPOINT = 1050;

export enum NavigationActionTypes {
  SHOW_USER_NAVIGATION = "@navigation/user/show",
  SET_ACTIVE_TAB = "@navigation/user/tab",
  SHOW_SPORTSBOOK = "@navigation/sportsbook/show",
  SHOW_SIDE_MENU = "@navigation/showsidemenu",
  IS_LANDING_PAGE = "@navigation/isLandingPage",
  SHOW_POKER = "@navigation/poker/show",
  ADD_PATH = "@navigation/add-path",
  CAPTCHA_LOADED = "@navigation/captcha-loaded",
  SELECT_MOBILE_PREVIEW = "@navigation/select/mobile/preview",
  SET_SIDEMENU_POSITION = "@navigation/set/sidemenu/position",
}

export type NavigationActions =
  | { type: NavigationActionTypes.SHOW_USER_NAVIGATION; show: boolean }
  | { type: NavigationActionTypes.SET_ACTIVE_TAB; tab: number }
  | { type: NavigationActionTypes.SHOW_SPORTSBOOK; show: boolean }
  | { type: NavigationActionTypes.SHOW_SIDE_MENU; show: boolean }
  | { type: NavigationActionTypes.IS_LANDING_PAGE; show: boolean }
  | { type: NavigationActionTypes.SHOW_POKER; show: boolean }
  | { type: NavigationActionTypes.ADD_PATH; path: string }
  | { type: NavigationActionTypes.CAPTCHA_LOADED }
  | { type: NavigationActionTypes.SELECT_MOBILE_PREVIEW; game: CasinoGameInfo }
  | { type: NavigationActionTypes.SET_SIDEMENU_POSITION; position: MenuPosition };

export const selectMobilePreviewGame = (game?: CasinoGameInfo) => ({ type: NavigationActionTypes.SELECT_MOBILE_PREVIEW, game: game });

export const captchaLoaded = () => ({ type: NavigationActionTypes.CAPTCHA_LOADED });
export const addPath = (path: string) => ({ type: NavigationActionTypes.ADD_PATH, path: path });
export const toggleShowUserNavigation = (show: boolean) => ({ type: NavigationActionTypes.SHOW_USER_NAVIGATION, show: show });

export const setActiveTab = (tab: number) => ({ type: NavigationActionTypes.SET_ACTIVE_TAB, tab: tab });

export const toggleShowSportsbook = (show: boolean) => {
  return { type: NavigationActionTypes.SHOW_SPORTSBOOK, show: show };
};

export const toggleShowPoker = (show: boolean) => {
  return { type: NavigationActionTypes.SHOW_POKER, show: show };
};

export const showSideMenu = (show: boolean) => {
  return { type: NavigationActionTypes.SHOW_SIDE_MENU, show: show };
};

/**
 * Closes the side menu only when it currently covers the page as an overlay —
 * expanded and not the docked desktop rail of a FIXED-position menu. Mirrors how
 * menu links close on click, for navigations triggered outside the menu's own
 * components (e.g. widget NAVIGATE messages).
 */
export const closeSideMenuOverlay = () => {
  return (dispatch: Dispatch, getState: () => AppState) => {
    const navigation = getState().navigation;
    if (!navigation?.isSideMenuExpanded) {
      return;
    }
    const isDockedDesktopRail = navigation.sideMenuPosition === MenuPosition.FIXED && window.innerWidth >= SIDE_MENU_DOCKED_BREAKPOINT;
    if (!isDockedDesktopRail) {
      dispatch(showSideMenu(false));
    }
  };
};

export const isLandingPage = (show: boolean) => {
  return { type: NavigationActionTypes.IS_LANDING_PAGE, show: show };
};

// Call in settings ( initial dispatch )
export const setSideMenuPosition = (position: MenuPosition) => {
  return { type: NavigationActionTypes.SET_SIDEMENU_POSITION, position: position };
};

export function setMenuStateInLocalStorage(menuState: boolean, menuPosition: MenuPosition | undefined) {
  if (menuPosition == MenuPosition.FIXED) {
    localStorage.setItem("menustate", menuState ? "on" : "off");
  }
}
