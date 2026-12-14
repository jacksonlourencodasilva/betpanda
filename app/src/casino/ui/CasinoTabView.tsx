import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadCasinoGames, loadStandaloneCategory, selectCategory, selectTab, standaloneCategoryReset } from "../CasinoActions";
import { AppState } from "../../RootReducer";
import "./styles/CasinoTabView.scss";
import { withRouter } from "react-router";
import { Redirect, RouteComponentProps } from "react-router-dom";
import {
  findCategory,
  getDefaultPageId,
  getPages,
  getSearchValue,
  getSelectedCategoryId,
  getSelectedPage,
  getSelectedTabId,
  getStandaloneCategory,
  getStandaloneCategoryId,
  getStandaloneCategoryStatus,
} from "../../selectors/casino-selectors";
import { usePrevious } from "../../user/ui/utils";
import { useCasinoFilterParams } from "./CasinoFilterParams";
import CasinoGames from "./CasinoGames";
import { LoadingCasinoGames } from "../LoadingCasinoLobby";
import { CasinoStatus } from "../CasinoReducer";
import { CasinoPage, MenuItem } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { isAcceptedCasinoSlug, LOBBY_ROUTE_MARKERS } from "../routing/casinoSlugs";
import { CasinoRouteParams, toResourceId } from "../routing/casinoRouteParams";

export const getTabFromProps = (props: CasinoTabViewProps) => {
  let tabId;
  if (props.match.params.tabId) {
    try {
      tabId = parseFloat(props.match.params.tabId);
      return tabId;
    } catch (e) {
      return undefined;
    }
  } else {
    return undefined;
  }
};
export const getPageFromProps = (props: CasinoTabViewProps) => {
  let pageId;
  if (props.match.params.pageId) {
    try {
      pageId = parseFloat(props.match.params.pageId);
    } catch (e) {
      return undefined;
    }
  } else {
    return undefined;
  }
  return pageId;
};

export const getCategoryFromProps = (props: CasinoTabViewProps) => {
  let pageId;
  if (props.match.params.catId) {
    try {
      pageId = parseFloat(props.match.params.catId);
    } catch (e) {
      return undefined;
    }
  } else {
    return undefined;
  }
  return pageId;
};

const translationNames = (translations?: { [index: string]: string }): string[] => Object.values(translations ?? {});

/**
 * Every name page `id` is known by, or undefined when no such page exists.
 *
 * The operator menu is a second, equally live source: it carries its own name for the
 * same page id, and that is the name the sitemap advertises. The raw `menu.items` is
 * deliberate — the country- and product-filtered menu selectors would drop a page whose
 * URL another country's menu has already put in front of a crawler.
 */
const collectPageNames = (id: number | undefined, pages: CasinoPage[], menuItems: MenuItem[]): (string | undefined)[] | undefined => {
  if (id === undefined) {
    return undefined;
  }

  const lobbyPages = pages.filter((page) => page.id === id);
  const subMenus = menuItems.map((item) => item.subMenu).filter((subMenu) => subMenu?.id === id);
  if (lobbyPages.length === 0 && subMenus.length === 0) {
    return undefined;
  }

  return [...lobbyPages.map((page) => page.name), ...subMenus.map((subMenu) => subMenu?.name)];
};

/**
 * Every name tab `id` is known by, or undefined when no such tab exists.
 *
 * Scanned across all pages rather than the page the URL names: the same tab id reaches us
 * both nested under a page and bare, and the menu names it independently of the lobby.
 */
const collectTabNames = (id: number | undefined, pages: CasinoPage[], menuItems: MenuItem[]): (string | undefined)[] | undefined => {
  if (id === undefined) {
    return undefined;
  }

  const lobbyTabs = pages.flatMap((page) => page.tabs ?? []).filter((tab) => tab.id === id);
  const menuTabs = menuItems.flatMap((item) => item.subMenu?.tabs ?? []).filter((tab) => tab.id === id);
  if (lobbyTabs.length === 0 && menuTabs.length === 0) {
    return undefined;
  }

  return [...lobbyTabs, ...menuTabs].flatMap((tab) => [tab.name, ...translationNames(tab.translations)]);
};

/**
 * Whether the ids and slugs the URL carries still name live lobby resources.
 *
 * The lobby resolves a page, tab or category from its numeric id alone, so every slug and
 * every id that names nothing renders the same lobby under a distinct URL. Each id and
 * each slug is judged on its own — the nested page+tab shape carries two of each.
 */
const isKnownCasinoRoute = (params: CasinoRouteParams, pages: CasinoPage[], menuItems: MenuItem[]): boolean => {
  // An empty lobby says nothing about which ids are real, and a wrong 404 on an indexed
  // URL costs more than an extra 200 on a junk one.
  if (pages.length === 0) {
    return true;
  }

  if (params.catId !== undefined) {
    const category = findCategory(pages, toResourceId(params.catId));
    return !!category && isAcceptedCasinoSlug(params.catName, [category.name, ...translationNames(category.translations)]);
  }

  if (params.pageId !== undefined) {
    const pageNames = collectPageNames(toResourceId(params.pageId), pages, menuItems);
    if (!pageNames || !isAcceptedCasinoSlug(params.pageName, pageNames)) {
      return false;
    }
  }

  if (params.tabId !== undefined) {
    // A marker names a bare route in its own right (`/casino/search`) rather than a tab, and
    // none of them declares a nested form or a second segment — nested under a page, or
    // followed by anything, the segment is judged as an ordinary id, not a marker.
    if (params.pageId === undefined && LOBBY_ROUTE_MARKERS.includes(params.tabId.toLowerCase())) {
      return params.name === undefined;
    }
    const tabNames = collectTabNames(toResourceId(params.tabId), pages, menuItems);
    if (!tabNames || !isAcceptedCasinoSlug(params.name, tabNames)) {
      return false;
    }
  }

  return true;
};

export type CasinoTabViewProps = RouteComponentProps<CasinoRouteParams>;
const CasinoTabView = (props: CasinoTabViewProps) => {
  const dispatch = useDispatch();
  const selectedPage = useSelector((app: AppState) => getSelectedPage(app));
  const selectedTab = useSelector((app: AppState) => getSelectedTabId(app));
  const selectedCategoryId = useSelector((app: AppState) => getSelectedCategoryId(app));
  const searchValue = useSelector((app: AppState) => getSearchValue(app));
  const isMobile = useSelector((app: AppState) => app.settings.mobile);
  const pages = useSelector((app: AppState) => getPages(app));
  const status = useSelector((app: AppState) => app.casino.status);
  const standaloneCategoryId = useSelector((app: AppState) => getStandaloneCategoryId(app));
  const standaloneCategoryStatus = useSelector((app: AppState) => getStandaloneCategoryStatus(app));
  const standaloneCategory = useSelector((app: AppState) => getStandaloneCategory(app));
  const { selectedProviders: selectedStudios, selectedFeatures: selectedTags } = useCasinoFilterParams();
  const prevCatRef = useRef<number | undefined>();
  const defaultPageId = useSelector((app: AppState) => getDefaultPageId(app));
  const scrollIntoViewElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    scrollIntoViewElement.current = document.getElementById("scroll-target");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(loadCasinoGames() as any);
  }, [dispatch]);

  const scrollIntoView = () => {
    scrollIntoViewElement.current?.scrollIntoView({ behavior: "smooth" });
  };
  const tabId = getTabFromProps(props);
  const pageId = getPageFromProps(props);
  const catId = getCategoryFromProps(props);
  // Parsed strictly, as isKnownCasinoRoute parses a placed category's id, so an off-lobby category
  // answers to exactly the URLs a placed one would.
  const standaloneCandidateId = toResourceId(props.match.params.catId);
  const prevTags = usePrevious(selectedTags);
  const prevStudios = usePrevious(selectedStudios);

  useEffect(() => {
    if (prevStudios != selectedStudios && (selectedStudios?.length ?? false)) {
      scrollIntoView();
    } else if (prevTags != selectedTags && (selectedTags?.length ?? false)) {
      scrollIntoView();
    }
  }, [selectedTags, selectedStudios, prevTags, prevStudios]);

  useEffect(() => {
    if (catId) {
      dispatch(selectCategory(catId));
    } else if (tabId != selectedTab || pageId != selectedPage || catId != selectedCategoryId) {
      const effectivePageId = pageId || defaultPageId;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(selectTab(tabId, effectivePageId) as any);
    } else if (!pageId) {
      const effectivePageId = defaultPageId;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(selectTab(tabId, effectivePageId) as any);
    }
    if (prevCatRef.current != catId) {
      scrollIntoView();
    }
    prevCatRef.current = catId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId, tabId, pageId, selectedCategoryId, defaultPageId]);

  // A category id that resolves to nothing in the downloaded lobby tree may still be a category the
  // operator serves but has not placed in any page — fetch it by id once the lobby has settled, so a
  // direct link to an unplaced category resolves instead of 404-ing.
  useEffect(() => {
    if (status !== CasinoStatus.DONE || standaloneCandidateId === undefined || findCategory(pages, standaloneCandidateId)) {
      return;
    }
    const settledForThisCategory =
      standaloneCategoryId === standaloneCandidateId &&
      (standaloneCategoryStatus === "loading" || standaloneCategoryStatus === "done" || standaloneCategoryStatus === "notfound");
    if (settledForThisCategory) {
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(loadStandaloneCategory(standaloneCandidateId) as any);
  }, [standaloneCandidateId, status, pages, standaloneCategoryId, standaloneCategoryStatus, dispatch]);

  // Every failure lands on not-found, including a transient one; forgetting it once the view is left
  // lets the next visit fetch again instead of 404-ing from the remembered result.
  useEffect(() => {
    return () => {
      dispatch(standaloneCategoryReset());
    };
  }, [dispatch]);

  // The route -> store selection dispatch above lands only after a commit, so the store
  // can briefly disagree with the URL. Rendering the tile grid against a mismatched
  // selection mounts the wrong view's images and tears them down one commit later —
  // WebKit re-downloads every torn-down image when it reappears. Hold the skeleton for
  // that commit instead. An active search owns the grid regardless of selection (search
  // clears the category, which this route's effect immediately restores).
  const selectionMatchesRoute = catId ? selectedCategoryId === catId : selectedCategoryId === undefined;
  if (!searchValue && !selectionMatchesRoute) {
    return <LoadingCasinoGames isMobile={isMobile} />;
  }

  // Judged last, and only once the lobby has settled: a route the store has not caught up
  // with yet is indistinguishable from one that names nothing.
  if (status === CasinoStatus.DONE) {
    const menuItems = getContainer().getSettingsService().getMenu().items ?? [];
    if (!isKnownCasinoRoute(props.match.params, pages, menuItems)) {
      // A category id absent from the lobby tree can only be judged once the on-demand fetch has
      // settled: hold the skeleton while it is in flight, and 404 if it finds no such category.
      const isStandaloneCandidate = standaloneCandidateId !== undefined && findCategory(pages, standaloneCandidateId) === undefined;
      if (!isStandaloneCandidate) {
        return <Redirect to={"/404"} />;
      }
      const resolvedForThisCategory = standaloneCategoryId === standaloneCandidateId;
      if (resolvedForThisCategory && standaloneCategoryStatus === "notfound") {
        return <Redirect to={"/404"} />;
      }
      if (!(resolvedForThisCategory && standaloneCategoryStatus === "done")) {
        return <LoadingCasinoGames isMobile={isMobile} />;
      }
      // Hold an off-lobby category to the same slug contract as a placed one: once its name is known,
      // a URL whose slug names neither the category nor a translation of it resolves nothing.
      if (
        standaloneCategory &&
        !isAcceptedCasinoSlug(props.match.params.catName, [standaloneCategory.name, ...translationNames(standaloneCategory.translations)])
      ) {
        return <Redirect to={"/404"} />;
      }
    }
  }

  return (
    <div className={"casino-tab-view"}>
      <CasinoGames />
    </div>
  );
};

export default withRouter(CasinoTabView);
