import { ContentStatus } from "../contenful/ContentfulReducer";
import { CasinoAdminLocaleSeo, CasinoGameLocaleSeo, CasinoLobbyCategory, CasinoPage } from "../http/protocol";
import { CasinoAdminSeoState, CasinoGameSeoState, CasinoStatus, StandaloneCategoryStatus } from "./CasinoReducer";
import { casinoCategoryCanonicalPath, casinoTabCanonicalPath } from "./routing/casinoCanonical";

export interface ResolvedCasinoSeo {
  title: string;
  description: string;
  keywords: string;
  imageUrl: string;
}

const isFilled = (value: string | null | undefined): value is string => value != null && value.trim() !== "";

const firstFilled = (...candidates: (string | null | undefined)[]): string => candidates.find(isFilled) ?? "";

/**
 * Resolves casino SEO per field: the category's admin value on a category route, else the selected
 * tab's admin value. A tab's text describes that tab, not a category, so a category route never uses it.
 * Admin SEO is set per tab and per category, never per page, since a page's URL shows the same lobby as
 * its first tab. Blank values count as unset, and the caller applies its own defaults for an empty
 * result. This is the same chain the admin editor previews, so what it promises is what players get.
 */
export const resolveCasinoSeo = (
  selectedTabId: number | undefined,
  validTabIds: number[],
  adminSeo?: CasinoAdminLocaleSeo,
  categoryId?: number,
): ResolvedCasinoSeo => {
  const onCategory = categoryId !== undefined;
  const chainTabId = onCategory ? undefined : selectedTabId;
  // Admin tab SEO is keyed by tab id across every page, and the selected tab can still belong to
  // another page (it survives navigation), so it only counts when the tab is on this page.
  const tabOnPage = chainTabId !== undefined && validTabIds.includes(chainTabId);
  const tabAdmin = tabOnPage ? adminSeo?.tabs?.[chainTabId] : undefined;
  const categoryAdmin = onCategory ? adminSeo?.categories?.[categoryId] : undefined;

  return {
    title: firstFilled(categoryAdmin?.title, tabAdmin?.title),
    description: firstFilled(categoryAdmin?.description, tabAdmin?.description),
    keywords: firstFilled(categoryAdmin?.keywords, tabAdmin?.keywords),
    imageUrl: firstFilled(categoryAdmin?.ogImageUrl, tabAdmin?.ogImageUrl),
  };
};

export interface CasinoSeoReadinessInputType {
  /** Maintenance or a disabled casino: the lobby never mounts, so the CMS casino page is never fetched. */
  lobbyHidden: boolean;
  lobbyStatus: CasinoStatus | undefined;
  casinoPageId: number | undefined;
  /** The CMS casino page, which carries the lobby's banners and dynamic content. */
  casinoPageContentStatus: ContentStatus;
  /** Admin SEO state for the active locale only; undefined while the stored state belongs to another locale. */
  adminSeo: CasinoAdminSeoState | undefined;
  selectedTabId: number | undefined;
  /** The page the lobby last selected a tab for; undefined until it has. */
  selectedPageId: number | undefined;
  /** Tabs of the page in view; empty until the lobby has loaded, and for a page without tabs. */
  validTabIds: number[];
  /** Whether the page's canonical is known, or known never to be; see isCasinoCanonicalSettled. */
  canonicalSettled: boolean;
}

const isSettled = (status: CasinoStatus | undefined): boolean => status === CasinoStatus.DONE || status === CasinoStatus.ERROR;
const isContentSettled = (status: ContentStatus): boolean => status === ContentStatus.SUCCESS || status === ContentStatus.ERROR;

/*
 * The lobby selects the page's first tab a render after it loads, and until then the selected tab can
 * still be the default page's. Admin SEO is set per tab, so the snapshot waits for a tab of this page.
 * Once the lobby has selected for this page, a tab that isn't on it (a URL naming another page's tab)
 * gets no tab SEO, so there is nothing left to wait for.
 */
const isTabSettled = (
  lobbyStatus: CasinoStatus | undefined,
  selectedTabId: number | undefined,
  validTabIds: number[],
  selectedForThisPage: boolean,
): boolean => {
  if (validTabIds.length === 0) {
    return isSettled(lobbyStatus);
  }
  return (selectedTabId !== undefined && validTabIds.includes(selectedTabId)) || (isSettled(lobbyStatus) && selectedForThisPage);
};

/**
 * Whether the crawler snapshot may be taken: once admin SEO has answered, so it carries the real title
 * rather than the default, and once the CMS casino page has, so it carries the banners and dynamic
 * content operators often write for search engines. A failed request counts as answered, since the page
 * then renders without it.
 */
export const isCasinoSeoReady = ({
  lobbyHidden,
  lobbyStatus,
  casinoPageId,
  casinoPageContentStatus,
  adminSeo,
  selectedTabId,
  selectedPageId,
  validTabIds,
  canonicalSettled,
}: CasinoSeoReadinessInputType): boolean => {
  if (lobbyHidden) {
    return true;
  }
  // The page id comes from the lobby or the URL. Once the lobby has settled without one, the lobby
  // never renders and the CMS casino page is never fetched, so there is nothing left to wait for.
  if (casinoPageId == null) {
    return isSettled(lobbyStatus);
  }
  return (
    isContentSettled(casinoPageContentStatus) &&
    adminSeo !== undefined &&
    isSettled(adminSeo.status) &&
    isTabSettled(lobbyStatus, selectedTabId, validTabIds, selectedPageId === casinoPageId) &&
    canonicalSettled
  );
};

/** What a casino lobby URL canonicalizes to, and the admin SEO target whose overrides apply to it. */
export interface CasinoCanonicalTargetType {
  kind: "tab" | "category";
  /** Undefined for a page without tabs, which has no tab to hold an override. */
  id: number | undefined;
  path: string;
}

export interface CasinoCanonicalRouteType {
  pageId?: number;
  tabId?: number;
  categoryId?: number;
  /** A lobby route without content of its own, such as /casino/search, has no canonical. */
  lobbyMarker: boolean;
}

export interface CasinoCanonicalTargetInputType {
  route: CasinoCanonicalRouteType;
  pages: CasinoPage[];
  /** The category the route names, once its name is known: from the lobby, or fetched on its own. */
  category: CasinoLobbyCategory | undefined;
}

const tabCanonicalTarget = (page: CasinoPage, tabIndex: number): CasinoCanonicalTargetType | undefined => {
  const tab = page.tabs?.[tabIndex];
  const path = casinoTabCanonicalPath({
    pageId: page.id,
    pageName: page.name,
    defaultPage: page.defaultPage,
    tabId: tab?.id,
    tabName: tab?.name,
    firstTab: tabIndex === 0,
  });
  return path === undefined ? undefined : { kind: "tab", id: tab?.id, path };
};

/**
 * Resolves the canonical of a lobby URL from the lobby tree, so every URL showing the same content gets
 * the same canonical. The lobby shows the page the route names, or the default page, so the tab is only
 * looked up on that page: a page URL without a tab, or one naming a tab that isn't on the page (another
 * page's, or one that doesn't exist), shows the page's first-tab content, so it takes that tab's canonical
 * and overrides. Undefined while the resource is not known yet, and for routes that have no canonical.
 */
export const resolveCasinoCanonicalTarget = ({ route, pages, category }: CasinoCanonicalTargetInputType): CasinoCanonicalTargetType | undefined => {
  if (route.lobbyMarker) {
    return undefined;
  }
  if (route.categoryId !== undefined) {
    const path = category?.id === route.categoryId ? casinoCategoryCanonicalPath({ id: category.id, name: category.name }) : undefined;
    return path === undefined ? undefined : { kind: "category", id: route.categoryId, path };
  }
  const page = route.pageId !== undefined ? pages.find((candidate) => candidate.id === route.pageId) : pages.find((candidate) => candidate.defaultPage);
  if (!page) {
    return undefined;
  }
  const tabIndex = page.tabs?.findIndex((tab) => tab.id === route.tabId) ?? -1;
  return tabCanonicalTarget(page, Math.max(tabIndex, 0));
};

export interface CasinoCanonicalSettledInputType {
  route: CasinoCanonicalRouteType;
  target: CasinoCanonicalTargetType | undefined;
  lobbyStatus: CasinoStatus | undefined;
  /** The standalone category fetch's status, only when it is for the route's category. */
  standaloneCategoryStatus: StandaloneCategoryStatus | undefined;
}

/**
 * Whether the snapshot may be taken as far as the canonical goes. A category's name, and so its
 * canonical, can arrive after the lobby when the category is not placed in it and is fetched on its own.
 * A tab or page route resolves from the lobby tree alone, whatever tab it names, so once the lobby has
 * settled its canonical is known. A route whose resource never resolves gets no canonical, so there is
 * then nothing left to wait for.
 */
export const isCasinoCanonicalSettled = ({ route, target, lobbyStatus, standaloneCategoryStatus }: CasinoCanonicalSettledInputType): boolean => {
  if (route.lobbyMarker || target !== undefined) {
    return true;
  }
  if (route.categoryId !== undefined) {
    return lobbyStatus === CasinoStatus.ERROR || standaloneCategoryStatus === "notfound";
  }
  return isSettled(lobbyStatus);
};

/** The head of a game page: its generated defaults, or those with admin SEO applied. */
export interface CasinoGameHeadType {
  title: string;
  description: string;
  keywords: string;
  imageUrl?: string;
}

/*
 * Applies an admin value only when it is filled, keeping the default exactly as generated otherwise
 * (firstFilled would also drop a blank default and so change the head of a game without SEO).
 */
const adminOr = <T extends string | undefined>(adminValue: string | null | undefined, fallback: T): string | T =>
  isFilled(adminValue) ? adminValue : fallback;

/**
 * Resolves a game page's head per field: the operator's admin SEO for the locale, else the generated
 * default. Admin keywords replace the generated list rather than extend it, so the operator controls it.
 */
export const resolveCasinoGameSeo = (gameSeo: CasinoGameLocaleSeo | undefined, defaults: CasinoGameHeadType): CasinoGameHeadType => ({
  title: adminOr(gameSeo?.title, defaults.title),
  description: adminOr(gameSeo?.description, defaults.description),
  keywords: adminOr(gameSeo?.keywords, defaults.keywords),
  imageUrl: adminOr(gameSeo?.ogImageUrl, defaults.imageUrl),
});

/** Whether the stored game SEO has answered for this game and locale; a failure counts, since the defaults apply. */
export const isCasinoGameSeoReady = (gameSeo: CasinoGameSeoState | undefined, gameId: number | undefined, locale: string): boolean =>
  gameId !== undefined && gameSeo?.gameId === gameId && gameSeo.locale === locale && isSettled(gameSeo.status);
