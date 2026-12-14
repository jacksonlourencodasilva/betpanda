import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { Route } from "react-router-dom";
import { CasinoPagePayload } from "../../contenful/types";
import { t } from "../../i18n";
import { DynamicContentView } from "../../landingpage/pagesection/DynamicContentView";
import Page from "../../layout/Page";
import Root from "../../layout/Root";
import { ProductMaintenance } from "../../ProductMaintenance";
import { AppState, useAppDispatch, useAppSelector } from "../../RootReducer";
import { fetchSettings } from "../../settings/SettingsActions";
import MetaHelmet from "../../utils/MetaHelmet";
import { loadCasinoGames } from "../CasinoActions";
import { CasinoStatus } from "../CasinoReducer";
import "./styles/CasinoPage.scss";
import CarouselComponent from "./CarouselComponent";
import { CasinoFilters } from "./CasinoFilters";
import CasinoSearch from "./CasinoSearch";
import CasinoTabMenu from "./CasinoTabMenu";
import CasinoTabView from "./CasinoTabView";
import { CasinoRouteParams, toResourceId } from "../routing/casinoRouteParams";
import MobileCasinoSearch from "./MobileCasinoSearch";
import { getLoggedIn } from "../../selectors/user-selectors";
import { isEmpty } from "../../user/ui/utils";
import {
  findCategory,
  getDefaultPage,
  getDefaultPageId,
  getPages,
  getSelectedCategoryId,
  getSelectedTabId,
  getStandaloneCategory,
  getStandaloneCategoryId,
  getStandaloneCategoryStatus,
  getTabsByPageId,
} from "../../selectors/casino-selectors";
import { getActiveCasinoMaintenance, getCountryWithFallback } from "../../selectors/settings-selectors";
import { RouteComponentProps, useRouteMatch } from "react-router";
import "./CasinoSearch.scss";
import { DefaultPageLoader } from "../../DefaultPageLoader";
import { useCasinoBonusContext } from "./useCasinoBonusContext";
import { CasinoCanonicalSourceType, useCasinoSeo } from "./useCasinoSeo";
import { isLobbyMarkerRoute } from "../routing/casinoCanonical";

const SCROLL_TARGET_ID = "scroll-target";

export const CasinoPage = () => {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);
  const status = useSelector((app: AppState) => app.casino.status);
  const dispatch = useAppDispatch();
  const settings = useSelector((app: AppState) => app.settings.settings);
  const selectedCategoryId: number | undefined = useSelector((app: AppState) => getSelectedCategoryId(app));
  const country = useSelector((app: AppState) => getCountryWithFallback(app));
  const title: string = settings?.title ?? "";
  const subtitle: string = t("meta.casino.title") || "";
  const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
  const description: string = t("meta.casino.description") || "";
  const keywords: string = t("meta.casino.keywords") || "";
  useCasinoBonusContext();
  const casinoPage = useSelector((app: AppState) => app.contentful.casinoPage);
  //let casinoPageId = useSelector((app : AppState) => getSelectedPageId(app))
  const defaultPageId = useSelector((app: AppState) => getDefaultPageId(app));
  const previousSelectedPageId = useSelector((app: AppState) => app.casino.previousSelectedPageId);
  const match = useRouteMatch<CasinoRouteParams>();
  const casinoPageId = toResourceId(match.params.pageId) ?? defaultPageId;

  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const casinoMaintenance = useSelector((app: AppState) => getActiveCasinoMaintenance(app));
  const selectedTabId = useSelector(getSelectedTabId);
  const defaultFirstTabId = useAppSelector((app) => getDefaultPage(app)?.tabs?.[0]?.id);
  const validTabIds = useSelector((app: AppState) => getTabsByPageId(app, casinoPageId ?? -1))
    .map((tab) => tab.id)
    .filter((id): id is number => id !== undefined);
  const pages = useAppSelector(getPages);
  const standaloneCategory = useAppSelector(getStandaloneCategory);
  const standaloneCategoryId = useAppSelector(getStandaloneCategoryId);
  const standaloneCategoryStatus = useAppSelector(getStandaloneCategoryStatus);

  let topDynamicContent;

  const loading = !country || !casinoPageId;

  const casinoPagePayload: CasinoPagePayload | undefined =
    casinoPage && casinoPage.length > 0 ? casinoPage.find((p) => p.casinoPageId === casinoPageId) : undefined;
  if (casinoPagePayload) {
    topDynamicContent = casinoPagePayload.topDynamicContent;
  }

  // Until settings load the lobby is pending rather than hidden, so the SEO snapshot keeps waiting for it.
  const lobbyHidden = !!casinoMaintenance || (settings !== undefined && !settings.casinoEnabled);
  const showLobby = settings !== undefined && !lobbyHidden;

  // On a category route this tab only feeds snapshot readiness, since resolution ignores tabs there. The
  // selected tab survives navigation into a category and can belong to another page, which would hold
  // readiness back, so a category waits on the default page's first tab instead.
  // The category comes from the route, not the store: the store selects it only a render after the lobby
  // settles and still holds it for a render after leaving, so either way the head would be stale in between.
  const seoCategoryId = toResourceId(match.params.catId);
  const seoTabId = seoCategoryId !== undefined ? defaultFirstTabId : selectedTabId;
  // The standalone fetch belongs to whichever category was last fetched, so only its answer for this route's category counts.
  const standaloneForRoute = seoCategoryId !== undefined && standaloneCategoryId === seoCategoryId;
  const canonicalSource: CasinoCanonicalSourceType = {
    route: {
      pageId: toResourceId(match.params.pageId),
      tabId: toResourceId(match.params.tabId),
      categoryId: seoCategoryId,
      lobbyMarker: isLobbyMarkerRoute(match.url, match.params),
    },
    pages,
    category: findCategory(pages, seoCategoryId) ?? (standaloneForRoute && standaloneCategoryStatus === "done" ? standaloneCategory : undefined),
    standaloneCategoryStatus: standaloneForRoute ? standaloneCategoryStatus : undefined,
  };
  const {
    seo,
    links,
    ready: seoReady,
  } = useCasinoSeo({
    seoTabId,
    validTabIds,
    casinoPageId,
    lobbyHidden,
    canonicalSource,
  });

  useEffect(() => {
    if (window.pageYOffset > 0) {
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    }

    loggedIn && localStorage.setItem("lastProductUsed", "casino");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(loadCasinoGames() as any);
    if (settings == undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchSettings() as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    if (previousSelectedPageId === casinoPageId || casinoPageId == null || previousSelectedPageId == null) return;

    window.scrollTo(0, 0);
  }, [previousSelectedPageId, casinoPageId]);

  let bannerHeight = useAppSelector((app) => app.casino.bannerHeight);
  if (bannerHeight == 0) {
    bannerHeight = undefined;
  }

  const currentPage = casinoPage?.find((d) => d.casinoPageId === Number(casinoPageId));
  const dynamicContent = currentPage?.dynamicContent;

  const allLoadingCompleted = !(status === CasinoStatus.LOADING || status === CasinoStatus.NONE || loading);

  const metaTitle = !isEmpty(seo.title) ? seo.title : fullTitle;
  const metaDescription = !isEmpty(seo.description) ? seo.description : description;

  return (
    <Root>
      <MetaHelmet
        title={metaTitle}
        description={metaDescription}
        keywords={!isEmpty(seo.keywords) ? seo.keywords : keywords}
        ogTitle={metaTitle}
        ogDescription={metaDescription}
        ogImage={seo.imageUrl}
        ready={seoReady}
        links={links}
      />
      {casinoMaintenance && <ProductMaintenance mw={casinoMaintenance} />}
      {!casinoMaintenance && !allLoadingCompleted && (
        <div className="content-height-reserve">
          <div className="preloader">
            <DefaultPageLoader />
          </div>
        </div>
      )}
      {showLobby && allLoadingCompleted && (
        <Page>
          <div className={"casino-container"}>
            {topDynamicContent && (
              <DynamicContentView
                dynamicContent={topDynamicContent}
                loggedIn={loggedIn}
              />
            )}
            <CarouselComponent />
            <div id={SCROLL_TARGET_ID}></div>
            {status === CasinoStatus.DONE && (
              <React.Fragment>
                {!selectedCategoryId && (
                  <div
                    className={"container-fluid  search-and-filter-wrapper"}
                    id={"casinoFilterWrapper"}
                  >
                    <div className={"container search-and-filter-container"}>
                      <div className={"row"}>
                        <div className={"col-md-9 filter-column"}>
                          <CasinoFilters />
                        </div>
                        <div className={"col-md-3 search-column"}>{!isMobile && <CasinoSearch />}</div>
                      </div>
                      {isMobile && (
                        <Route
                          path={"/casino/:search?"}
                          component={MobileCasinoSearch}
                        />
                      )}
                    </div>
                  </div>
                )}
                <CasinoTabMenu />
                <Route
                  exact
                  path={["/casino/:tabId?/:name?", "/casino/page/:pageId/:pageName/:tabId?/:name?", "/casino/category/:catId?/:catName?"]}
                  component={CasinoTabView}
                />
              </React.Fragment>
            )}
            {status == CasinoStatus.ERROR && (
              <div className={"container"}>
                <div className={"row"}>
                  <div className={"col-md-12"}>
                    <div className={"alert alert-warning"}>Unable to load casino games, please try again or contact support</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Page>
      )}
      {dynamicContent && (
        <DynamicContentView
          dynamicContent={dynamicContent}
          loggedIn={loggedIn}
        />
      )}
    </Root>
  );
};
export const CasinoPageWrapper = (props: RouteComponentProps<{ pageId?: string }>) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const param = (props?.match?.params as any)?.pageId;
  let key = "default";
  //only if page id, other params might be sent in the pageId path slot
  if (param && "" + parseInt(param) == param) {
    key = param;
  }

  return (
    <CasinoPage
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {...(props as any)}
      key={key}
    />
  );
};
export default CasinoPageWrapper;
