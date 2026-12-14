import { GameDisplay } from "../../http/protocol";
import { toSEOFriendlyString } from "../../user/ui/utils";
import { prettyUrl } from "../../utils/UrlUtils";
import { CasinoRouteParams } from "./casinoRouteParams";
import { LOBBY_ROUTE_MARKERS } from "./casinoSlugs";

/*
 * Canonical paths are locale-free and built from a resource's base name, never a translation, so every
 * language version differs only in its locale segment. The admin SEO editor builds the same paths
 * (casinoSeoUrl.ts) to show the operator the automatic canonical; the two must stay identical, and
 * both suites assert against frontend/shared-test-fixtures/casinoCanonicalPaths.json.
 */
/*
 * A name without letters or digits (e.g. "!!!") has no prettyUrl slug. Page, tab and game routes 404 without
 * one, and a category canonical keeps the same shape. The routes also accept the toSEOFriendlyString form
 * (casinoSlugCandidates), so that is the fallback, encoded so a "?" or "#" in the name can't end the path.
 */
const toCanonicalSlug = (name?: string): string => prettyUrl(name ?? "") || encodeURIComponent(toSEOFriendlyString(name));

export interface CasinoTabCanonicalPartsType {
  pageId?: number;
  pageName?: string;
  defaultPage?: boolean;
  tabId?: number;
  tabName?: string;
  /** The page shows its first tab when opened without one, so that tab's canonical is the page's own URL. */
  firstTab?: boolean;
}

const casinoPageCanonicalPath = (pageId?: number, pageName?: string, defaultPage?: boolean): string | undefined => {
  if (defaultPage) {
    return "/casino";
  }
  if (pageId === undefined) {
    return undefined;
  }
  return `/casino/page/${pageId}/${toCanonicalSlug(pageName)}`;
};

/**
 * The canonical path of a casino tab: the default page lives at /casino and its other tabs at
 * /casino/{tabId}/{slug}; any other page at /casino/page/{id}/{slug} and its other tabs below it.
 * Undefined while an id the path needs is unknown.
 */
export const casinoTabCanonicalPath = ({ pageId, pageName, defaultPage, tabId, tabName, firstTab }: CasinoTabCanonicalPartsType): string | undefined => {
  const pagePath = casinoPageCanonicalPath(pageId, pageName, defaultPage);
  if (pagePath === undefined || firstTab) {
    return pagePath;
  }
  if (tabId === undefined) {
    return undefined;
  }
  return `${pagePath}/${tabId}/${toCanonicalSlug(tabName)}`;
};

export interface CasinoCategoryCanonicalPartsType {
  id?: number;
  name?: string;
}

/** The canonical path of a casino category, /casino/category/{id}/{slug}; undefined before the category has an id. */
export const casinoCategoryCanonicalPath = ({ id, name }: CasinoCategoryCanonicalPartsType): string | undefined =>
  id === undefined ? undefined : `/casino/category/${id}/${toCanonicalSlug(name)}`;

export interface CasinoGameCanonicalPartsType {
  id?: number;
  name?: string;
  display?: GameDisplay;
}

/**
 * Follows toLaunchUrl without its launch-mode segment, since every mode shows the same game page:
 * a named embedded game lives at /originals/{slug}, every other game at /casino/play/{id}/{slug}.
 */
export const casinoGameCanonicalPath = ({ id, name, display }: CasinoGameCanonicalPartsType): string | undefined => {
  if (name && display === GameDisplay.EMBEDDED) {
    return `/originals/${toCanonicalSlug(name)}`;
  }
  return id === undefined ? undefined : `/casino/play/${id}/${toCanonicalSlug(name)}`;
};

/**
 * Routes that render the casino lobby without naming a page, tab or category of their own, such as
 * /casino/search. They match the lobby's route, so they are told apart by the segment in the tab slot.
 */
export const isLobbyMarkerRoute = (url: string, params: CasinoRouteParams): boolean => {
  if (params.pageId !== undefined || params.catId !== undefined) {
    return false;
  }
  const tabSlot = params.tabId ?? url.split("/")[2];
  return tabSlot !== undefined && LOBBY_ROUTE_MARKERS.includes(tabSlot.toLowerCase());
};
