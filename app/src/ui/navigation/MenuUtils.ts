import { CasinoPage, MenuItem, MenuItemType, Settings, SubMenuTab as ProtocolSubMenuTab } from "../../http/protocol";

import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { toSEOFriendlyString } from "../../user/ui/utils";
import type { IconName } from "../../core/ui/atoms/Icon/Icon";

export interface MenuItemIcon {
  className?: string;
  name?: IconName;
}
export interface MenuItemData {
  type: MenuItemType;
  name?: string;
  active: boolean;
  icon?: MenuItemIcon;
  iconText?: string;
  text: string;
  url: string;
  external?: boolean;
  target?: string;
  className?: string;
  subMenu?: SubMenu;
  expandSubmenuOnly?: boolean;
  supportLink?: boolean;
  disableSidebarCollapse?: boolean;
  downloadAppLink?: boolean;
}

export interface SubMenu {
  defaultCasinoPage?: boolean;
  icon?: string;
  id?: number;
  name?: string;
  tabs?: SubMenuTab[];
}

export interface SubMenuTab {
  icon?: string;
  id?: number;
  name?: string;
  target?: string;
  translations?: { [index: string]: string };
  type?: MenuItemType;
  url?: string;
  className: string;
}

export const getMenuUrl = (m: MenuItem): string => {
  if (m.type == MenuItemType.CUSTOM) {
    if (m.url) {
      return m.url;
    } else {
      return "/";
    }
  } else {
    let path = "";
    if (m.type == MenuItemType.CASINO && m.subMenu == undefined) {
      path = "casino";
    } else if (m.type == MenuItemType.CASINO && m.subMenu !== undefined) {
      const casinoUrl = isDefaultPage(m);
      return casinoUrl ?? "/";
    } else if (m.type == MenuItemType.POKER) {
      path = "poker";
    } else if (m.type == MenuItemType.RACING) {
      path = "racing";
    } else if (m.type == MenuItemType.SPORTSBOOK) {
      path = "sportsbook";
    }
    return "/" + path;
  }
};

export const getActiveClass = (path: string, m?: MenuItem, casioPage?: CasinoPage): boolean => {
  if (!m) {
    return false;
  }

  if (m.type == MenuItemType.CUSTOM && m.url && m.url.startsWith("/") && isExactMatch(path, m.url)) {
    return true;
  } else if (m.type == MenuItemType.POKER && isActiveSection("/poker", path)) {
    return true;
  } else if (m.type == MenuItemType.SPORTSBOOK && isActiveSection("/sportsbook", path)) {
    return true;
  } else if (m.type == MenuItemType.RACING && isActiveSection("/racing", path)) {
    return true;
  } else if (m.type == MenuItemType.CASINO && isCasinoSectionActive(getMenuUrl(m), path)) {
    return true;
  } else if (
    m.type == MenuItemType.CUSTOM &&
    m.url &&
    casioPage &&
    casioPage.defaultPage == false &&
    m.url.startsWith("/casino/page/" + casioPage.id) &&
    path.startsWith("/casino/page/" + casioPage.id)
  ) {
    return true;
  }
  return false;
};
export const getTranslationMap = (lng: string, defaultTranslation?: string, translations?: { [key: string]: string }) => {
  if (translations && translations[lng]) {
    return translations[lng];
  } else {
    return defaultTranslation;
  }
};
export const getItemText = (lng: string, menuItem: MenuItem): string => {
  if (menuItem.type == MenuItemType.CUSTOM) {
    const translation = getTranslationMap(lng, menuItem.name, menuItem.translations);
    if (!translation) {
      return "";
    }
    return translation;
  } else if (menuItem.type == MenuItemType.CASINO && menuItem.name) {
    const translation = getTranslationMap(lng, menuItem.name, menuItem.translations);
    if (!translation) {
      return "";
    }
    return translation;
  }
  return t("navmenu." + menuItem.type);
};
export const getItemIcon = (menuItem: MenuItem): MenuItemIcon => {
  switch (menuItem.type) {
    case MenuItemType.CASINO:
      return { className: "custom-icons-cherry" };
    case MenuItemType.SPORTSBOOK:
      return { name: "materialSportsBaseball" };
    case MenuItemType.POKER:
      return { className: "custom-icons-spade" };
    case MenuItemType.RACING:
      return { className: "custom-icons-horse" };
    case MenuItemType.CUSTOM:
      return { className: "custom-icons custom-icons-" + toSEOFriendlyString(menuItem.name) };
    default:
      return { className: "" };
  }
};
export const isProductEnabled = (type?: MenuItemType, settings?: Settings) => {
  if (type == MenuItemType.CUSTOM) {
    return true;
  }
  if (!type || !settings) {
    return false;
  }
  if (type == MenuItemType.POKER) {
    return settings.pokerEnabled;
  } else if (type == MenuItemType.SPORTSBOOK) {
    return settings.sportsbookEnabled;
  } else if (type == MenuItemType.CASINO) {
    return settings.casinoEnabled;
  } else if (type == MenuItemType.RACING) {
    return settings.racingEnabled;
  }

  return false;
};

export function isExactMatch(currentPath: string, itemPath?: string): boolean {
  return typeof itemPath != "undefined" && itemPath == currentPath;
}

// The numeric page id of a specific casino sub-page (`/casino/page/{id}/...`), or
// undefined for the default casino landing / a generic `/casino/{game}` route. The
// id is what distinguishes two CASINO-typed submenu parents (a default "Casino" and
// a "Live Casino") that otherwise share the `/casino` section root.
export function casinoPageId(path?: string): string | undefined {
  return path?.match(/^\/casino\/page\/(\d+)(?:\/|$)/)?.[1];
}

function casinoParents(): MenuItem[] {
  return (getContainer().getSettingsService().getMenu().items ?? []).filter((item) => item.type == MenuItemType.CASINO);
}

// True when a non-default casino parent (`/casino/page/{id}/...`) owns this page id,
// so the generic "Casino" parent yields the highlight to it on that page's routes.
function casinoParentTargetsPage(parents: MenuItem[], pageId: string): boolean {
  return parents.some((item) => item.subMenu && !item.subMenu.defaultCasinoPage && item.subMenu.id != undefined && String(item.subMenu.id) == pageId);
}

// Whether a CASINO-typed item should carry the active highlight for the current path.
// With a single casino parent the whole `/casino` subtree belongs to it. Only when an
// operator configures a second casino parent do the two
// disambiguate: a page-specific parent lights on its own `/casino/page/{id}` routes,
// and the default "Casino" lights on everything except pages another parent owns — so
// the two never highlight together.
export function isCasinoSectionActive(menuUrl: string, currentPath: string): boolean {
  if (!isActiveSection("/casino", currentPath)) {
    return false;
  }
  const parents = casinoParents();
  if (parents.length <= 1) {
    return true;
  }
  const menuPageId = casinoPageId(menuUrl);
  const currentPageId = casinoPageId(currentPath);
  if (menuPageId) {
    return menuPageId == currentPageId;
  }
  return !currentPageId || !casinoParentTargetsPage(parents, currentPageId);
}

export function isActiveSection(sectionPath: string, currentPath: string) {
  const menu = getContainer().getSettingsService().getMenu();
  if (menu.items && menu.items.find((i) => i.type == MenuItemType.CUSTOM && i.url === currentPath && i.url !== sectionPath)) {
    return false;
  }
  return currentPath.startsWith(sectionPath);
}

export const isExternalLink = (m: MenuItem) => {
  return !m.url?.startsWith("/") && m.type == MenuItemType.CUSTOM;
};
export const pathToClass = (m: MenuItem) => {
  if (isExternalLink(m)) {
    return "external";
  } else {
    let menuUrl = getMenuUrl(m);
    if (menuUrl.startsWith("/")) {
      menuUrl = menuUrl.replace("/", "");
    }
    return menuUrl.replaceAll("/", "-");
  }
};
export const mapMenuItemData = (m: MenuItem, lng: string, pathname: string, casinoPage?: CasinoPage) => {
  const mapped: MenuItemData = {
    type: m.type ? m.type : MenuItemType.CUSTOM,
    name: m.name ? m.name : m.type,
    text: getItemText(lng, m),
    active: getActiveClass(pathname, m, casinoPage),
    icon: m.icon ? { className: m.icon } : getItemIcon(m),
    url: getMenuUrl(m),
    external: isExternalLink(m),
    className: m.type + " " + toSEOFriendlyString(m.name),
    subMenu:
      m.subMenu !== undefined
        ? {
            defaultCasinoPage: m.subMenu.defaultCasinoPage,
          }
        : undefined,
    target: m.target,
  };
  return mapped;
};

/**
 * Generic function to determine if a menu item is active.
 * Works for any menu item type (POKER, CASINO, SPORTSBOOK, RACING, CUSTOM, etc.)
 * without requiring type-specific logic or code changes when adding new menu items.
 *
 * @param match - React Router match object
 * @param location - Current location with pathname
 * @param menuItem - Menu item data with url, type, and other properties
 * @returns true if the menu item should be highlighted as active
 */
export function isMenuItemActive(match: { isExact?: boolean } | null, location: { pathname: string }, menuItem: MenuItemData): boolean {
  // External links are never "active" within the app navigation
  if (menuItem.external) {
    return false;
  }

  // Typed product items (SPORTSBOOK/POKER/RACING) highlight on the whole section
  // subtree. CASINO is the exception: an operator may configure two CASINO-typed
  // parents (default "Casino" plus a "Live Casino" at `/casino/page/{id}`), so it
  // disambiguates by the item's own page id instead of matching all of `/casino`.
  switch (menuItem.type) {
    case MenuItemType.CASINO:
      return isCasinoSectionActive(menuItem.url, location.pathname);
    case MenuItemType.SPORTSBOOK:
      return isActiveSection("/sportsbook", location.pathname);
    case MenuItemType.POKER:
      return isActiveSection("/poker", location.pathname);
    case MenuItemType.RACING:
      return isActiveSection("/racing", location.pathname);
  }

  // A root link ("/") is a prefix of every path, so the section match below would
  // report it active on every route. It belongs to the landing route alone, which is
  // exactly what NavLink's own exact match already tells us.
  if (menuItem.url === "/") {
    return match?.isExact ?? false;
  }

  // CUSTOM items: distinguish operator-configured sub-pages by their /page/{id}/
  // segment so that two CUSTOM items at different page IDs don't collide.
  const currentPageMatch = location.pathname.match(/\/page\/(\d+)\//);
  const menuPageMatch = menuItem.url.match(/\/page\/(\d+)\//);

  if (currentPageMatch || menuPageMatch) {
    const currentPageId = currentPageMatch?.[1];
    const menuPageId = menuPageMatch?.[1];

    if (currentPageId && menuPageId) {
      return currentPageId === menuPageId;
    }

    if (currentPageId || menuPageId) {
      return match?.isExact ?? false;
    }
  }

  return isActiveSection(menuItem.url, location.pathname);
}

/**
 * @deprecated Use isMenuItemActive instead. This is kept for backward compatibility.
 */
export function isCasinoMenuItemActive(match: { isExact?: boolean } | null, location: { pathname: string }, m: MenuItemData): boolean {
  return isMenuItemActive(match, location, m);
}

export const mapMenuItem = (item: MenuItem, lng: string, pathname: string) => {
  /* if(item.supportLink) return; */
  if (item.includeInSidebarMenu) {
    switch (item.type) {
      case MenuItemType.CASINO:
        if (item.subMenu) {
          return mapCasinoMenu(item, lng, pathname);
        } else {
          return mapMenuItemDataSideMenu(item, lng, pathname);
        }
      case MenuItemType.CUSTOM:
        if (item.subMenu) {
          return mapCustomMenu(item, lng, pathname);
        } else {
          return mapMenuItemDataSideMenu(item, lng, pathname);
        }
      default:
        return mapMenuItemDataSideMenu(item, lng, pathname);
    }
  }
};

export const mapMenuItemDataSideMenu = (m: MenuItem, lng: string, pathname: string, casinoPage?: CasinoPage) => {
  const mapped: MenuItemData = {
    type: m.type ? m.type : MenuItemType.CUSTOM,
    name: m.name ? m.name : m.type,
    text: getItemText(lng, m) as string,
    active: getActiveClass(pathname, m, casinoPage),
    icon: m.icon ? { className: m.icon } : {},
    url: getMenuUrl(m),
    external: isExternalLink(m),
    className: m.type + " " + toSEOFriendlyString(m.name),
    target: m.target,
    supportLink: m.supportLink,
    downloadAppLink: m.downloadAppLink,
    disableSidebarCollapse: m.disableSidebarCollapse,
  };
  return mapped;
};

const mapCasinoMenu = (item: MenuItem, lng: string, pathname: string) => {
  const mapped: MenuItemData = {
    type: item.type ? item.type : MenuItemType.CASINO,
    name: item.name ? item.name : item.type,
    url: item.subMenu ? isDefaultPage(item) : getMenuUrl(item),
    expandSubmenuOnly: item.expandSubmenuOnly,
    className: item.type + " " + toSEOFriendlyString(item.name),
    external: item.subMenu ? false : isExternalCustomLink(item.url ?? ""),
    active: getActiveClass(pathname, item, { defaultPage: item.subMenu?.defaultCasinoPage }),
    text: getItemText(lng, item) as string,
    icon: { className: item.icon ?? "" },
    subMenu: mapSubMenu(lng, item),
  };
  return mapped;
};

const isDefaultPage = (item: MenuItem) => {
  if (item.subMenu?.defaultCasinoPage) {
    return `/casino`.toLowerCase();
  } else {
    return `/casino/page/${item.subMenu?.id}/${toSEOFriendlyString(item.subMenu?.name)}`.toLowerCase();
  }
};

const getSubMenuUrl = (item: MenuItem, tab: ProtocolSubMenuTab) => {
  if (tab.type === MenuItemType.CASINO) {
    if (item.subMenu?.defaultCasinoPage) {
      return `/casino/${tab.id}/${toSEOFriendlyString(tab.name)}`.toLowerCase();
    } else {
      return `/casino/page/${item.subMenu?.id}/${toSEOFriendlyString(item.subMenu?.name)}/${tab.id}/${toSEOFriendlyString(tab.name)}`.toLowerCase();
    }
  } else if (tab.type === MenuItemType.CUSTOM) {
    return tab.url;
  }
};

const mapCustomMenu = (item: MenuItem, lng: string, pathname: string) => {
  const mapped: MenuItemData = {
    type: item.type ? item.type : MenuItemType.CUSTOM,
    name: item.name ? item.name : item.type,
    url: getMenuUrl(item),
    expandSubmenuOnly: item.expandSubmenuOnly,
    className: item.type + " " + toSEOFriendlyString(item.name),
    external: item.subMenu ? false : isExternalCustomLink(item.url ?? ""),
    active: getActiveClass(pathname, item, { defaultPage: item.subMenu?.defaultCasinoPage }),
    text: getItemText(lng, item) as string,
    icon: { className: item.icon ?? "" },
    subMenu: mapSubMenu(lng, item),
  };
  return mapped;
};

export const isExternalCustomLink = (url: string) => {
  return !url?.startsWith("/");
};

const mapSubMenu = (lng: string, item?: MenuItem) => {
  if (!item?.subMenu) {
    return undefined;
  }
  return {
    id: item.subMenu.id,
    name: item.subMenu.name,
    tabs: item.subMenu.tabs?.map((tab) => {
      return {
        id: tab.id,
        url: getSubMenuUrl(item, tab),
        type: tab.type,
        target: tab.target ?? "",
        icon: tab.icon,
        name: getTranslationMap(lng, tab.name, tab.translations) as string,
        className: item.type + " " + toSEOFriendlyString(tab.name),
      };
    }),
  };
};
