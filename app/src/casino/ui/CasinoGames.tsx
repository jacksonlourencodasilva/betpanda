import React, { ReactNode, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import "./CasinoGames.scss";
import InfiniteScroll from "react-infinite-scroller";
import { useLocation, withRouter } from "react-router";
import { Link } from "react-router-dom";
import { CasinoGameInfo, CasinoGameInfo as CasinoGame, CasinoLobbyCategory, CasinoLobbyCategoryType, CasinoStudio, Style } from "../../http/protocol";
import { t } from "../../i18n";
import GameListSectionComponent from "../../landingpage/pagesection/GameListSectionComponent";
import { toLaunchUrl } from "../../utils/UrlUtils";
import { AppState, useAppDispatch } from "../../RootReducer";
import {
  GameState,
  getFilteredGames,
  getIsFilterActiveBonusGames,
  getSelectedCategory,
  getSelectedPageId,
  isSearching,
  MAX_NR_OF_GAMES_RENDERED,
} from "../../selectors/casino-selectors";
import { getLoggedIn } from "../../selectors/user-selectors";
import Translator, { mapToTranslations } from "../../Translator";
import { BrandLink } from "../../ui/buttons/buttons";
import { toSEOFriendlyString } from "../../user/ui/utils";
import { toggleFavouriteGame, updateGamesWithImageUrl } from "../CasinoActions";
import { LoadingCasinoGames } from "../LoadingCasinoLobby";
import { useCasinoFilterParams, useIsFilterParamsActive } from "./CasinoFilterParams";
import CasinoGameThumbnail, { computeCategoryStyle, configuredTileBasisPercent } from "./CasinoGameThumbnail";
import { HorizontalTileBudget } from "./HorizontalTileBudget";
import { useDoLobbySearch } from "./LobbySearch";
import ImgixImage from "../../core/ui/molecules/ImgixImage/ImgixImage";
import { isImgixUrl } from "../../core/utils/imgixUtils";
import FadeInImage from "../../core/ui/molecules/FadeInImage/FadeInImage";
import { rowVariantClass } from "./casinoRowVariant";
import { ProgressiveGamesRow } from "./ProgressiveGamesRow";
import { Icon } from "../../core/ui/atoms/Icon/Icon";

const PAGE_SIZE = 20;

// Rough lobby row height used only to convert the viewport height into a number of
// rows that must mount real tiles synchronously. An IntersectionObserver callback
// lands a frame late, so observing above-the-fold rows would flash placeholders in
// the first paint and move LCP — index-based eagerness forecloses that.
const ESTIMATED_ROW_HEIGHT_PX = 250;

// A mobile scroller row shows roughly two 45%-wide tiles; four placeholder tiles
// cover the visible strip with margin without reserving the full off-screen strip.
const MOBILE_SCROLLER_PLACEHOLDER_TILES = 4;

// Single source for the static row's class list: the ProgressiveGamesRow placeholder
// must reserve space with the exact classes the real row renders with, or the
// placeholder->real swap shifts layout.
const staticGamesListClassName = (variant?: Style, categoryName?: string): string =>
  `row games-list limited-games-list ${rowVariantClass(variant)} ${categoryName ?? ""}`;

const COMPACT_ROW_CLASS_NAME = "row games-list limited-games-list small-list";

// Mirrors the mobile tile width CasinoGames.scss owns via --casino-scroller-tile-basis,
// for the batch-size estimate below — an estimate runs before any row exists to read the
// property off, and its only effect is how many tiles the first infinite batch holds.
const MOBILE_TILE_BASIS_PERCENT = 45;

// Deliberately rough tile geometry for the infinite paths: the stylesheet's default
// `--casino-games-list-tile-aspect` (CasinoGames.scss) plus a fixed allowance for the
// meta strip under the thumbnail. The estimate only has to land the initial batch just
// past the fold — exactness buys nothing here.
const INFINITE_TILE_ASPECT = 0.81;
const INFINITE_TILE_META_HEIGHT_PX = 56;

// Total height the initial batch spans, in viewports — so a quarter of it sits past the
// fold, enough for the page to scroll. Depth is expensive on wide categories: every
// extra viewport costs a whole row of tiles, and a ten-column row is ten tiles, so
// look-ahead here buys far less than it costs.
const INITIAL_BATCH_VIEWPORTS = 1.25;

// Ceiling on the batch regardless of geometry. Wide layouts fit so many tiles per
// viewport that the height-derived count grows past what a player can consume before
// scrolling; a scroll event then tops it up. Narrow layouts never reach the cap.
// The fold estimate below outranks it, because paging is scroll-driven and a grid that
// ends above the fold has nothing to scroll. That estimate shares the rough row height
// above, so treat it as aiming at the fold rather than guaranteeing it — the page's
// header, filters and footer are what actually keep these routes scrollable.
const MAX_INITIAL_BATCH_TILES = PAGE_SIZE * 3;

// How far below the fold a page append is triggered, replacing the library's fixed
// 250px so the trigger scales with the viewport. It must stay under the runway the
// initial batch leaves below the fold: a threshold wider than that runway is already
// satisfied at mount, and the smooth scroll the category route performs on arrival then
// feeds it scroll events, appending pages before the player has touched anything.
// This does NOT keep an append off-screen — the loader and footer sit inside the
// viewport when a page lands and are displaced by it. Fixing that needs reserved space
// below the grid, not an earlier trigger.
const PAGE_APPEND_THRESHOLD_VIEWPORTS = 0.5;

// Categories without a configured itemView wrap at the stylesheet's own tile width;
// five per row approximates the default desktop grid for the batch estimate.
const DEFAULT_DESKTOP_COLUMNS = 5;

export interface Pager {
  page: number;
  start: number;
  stop: number;
}

/**
 * Upper bound of the pager's slice after loading `page`, growing from wherever the
 * slice already is. The initial batch is viewport-sized and usually larger than
 * PAGE_SIZE, while InfiniteScroll's internal page counter starts at 1 regardless — a
 * plain `page * PAGE_SIZE` would shrink the slice below the already-mounted tiles and
 * unmount them. Clamping to the previous stop keeps mounting strictly add-only.
 */
export const nextPagerStop = (previousStop: number, page: number, initialStop: number): number => Math.max(previousStop, initialStop + page * PAGE_SIZE);

/**
 * Viewport-proportional initial slice for the infinite paths (category, filter,
 * search): enough rows to reach just past the fold, so scrolling can engage paging.
 * The row height it works from is an estimate, so treat that as the aim rather than a
 * promise — see MAX_INITIAL_BATCH_TILES. With the InfiniteScroll auto-load
 * disabled, this is the only bound on the mount-time batch. Two floors outrank
 * MAX_INITIAL_BATCH_TILES — PAGE_SIZE, and whatever it takes to cover the fold — for the
 * reason given at that constant.
 */
export const initialPagerStopForViewport = (mobile: boolean, itemView?: number | null): number => {
  const tileBasisPercent = configuredTileBasisPercent(itemView) ?? (mobile ? MOBILE_TILE_BASIS_PERCENT : 100 / DEFAULT_DESKTOP_COLUMNS);
  // Rounded, not floored: the basis is a 4-decimal percentage, so inverting it lands
  // just under the whole column count it came from (a six-column basis inverts to
  // 5.9999) and flooring would drop a column from every row.
  const columns = Math.max(1, Math.round(100 / tileBasisPercent));
  const tileWidthPx = (window.innerWidth * tileBasisPercent) / 100;
  const estimatedRowHeightPx = tileWidthPx * INFINITE_TILE_ASPECT + INFINITE_TILE_META_HEIGHT_PX;
  const heightDerivedTiles = columns * Math.ceil((window.innerHeight * INITIAL_BATCH_VIEWPORTS) / estimatedRowHeightPx);
  const tilesReachingFold = columns * Math.ceil(window.innerHeight / estimatedRowHeightPx);
  return Math.max(PAGE_SIZE, tilesReachingFold, Math.min(MAX_INITIAL_BATCH_TILES, heightDerivedTiles));
};

/** Distance below the fold at which the next page appends. See the constant's rationale. */
export const pageAppendThresholdPx = (): number => Math.round(window.innerHeight * PAGE_APPEND_THRESHOLD_VIEWPORTS);

const Scroller = (props: {
  infinite: boolean;
  children: ReactNode;
  load: (page: number) => void;
  hasMore: () => boolean;
  variant?: Style;
  categoryName?: string;
}) => {
  const variant = rowVariantClass(props.variant);
  const classname = props.categoryName ? props.categoryName : "";
  if (props.infinite == true) {
    return (
      <InfiniteScroll
        className={`row games-list ${variant} ${classname}`}
        pageStart={0}
        // The library re-attaches its scroll listener on every componentDidUpdate and,
        // when initialLoad is set, fires it immediately — each load re-renders, which
        // re-fires, cascading several pages before any user input. The viewport-sized
        // initial pager stop already covers the fold, so paging only needs real
        // scroll/resize events.
        initialLoad={false}
        threshold={pageAppendThresholdPx()}
        loadMore={(page) => props.load(page)}
        hasMore={props.hasMore()}
        loader={
          <div
            className="loader"
            key={0}
          >
            Loading ...
          </div>
        }
      >
        {props.children}
      </InfiniteScroll>
    );
  } else {
    return <div className={staticGamesListClassName(props.variant, props.categoryName)}>{props.children}</div>;
  }
};

// Owns the scrolling row element so the budget's extension sentinel can be observed
// against the row itself rather than the window — horizontal scrolling inside the row
// is what mounts more tiles. Mobile static rows only; desktop rows wrap instead of
// scrolling sideways.
const BudgetedScrollerRow = (props: { className: string; total: number; tileBasisPercent?: number; renderTile: (index: number) => ReactNode }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={scrollerRef}
      className={props.className}
    >
      <HorizontalTileBudget
        total={props.total}
        tileBasisPercent={props.tileBasisPercent}
        scrollerRef={scrollerRef}
        renderTile={props.renderTile}
      />
    </div>
  );
};

function GameOrStudioLink(props: { game?: CasinoGameInfo; studio?: CasinoStudio; children: ReactNode; pageId: number }) {
  const { filterProviders } = useCasinoFilterParams();
  const filterStudio = () => {
    if (props.studio?.id) {
      filterProviders([props.studio?.id]);
    }
  };
  const scroll = () => {
    document.getElementById("casinoFilterWrapper")?.scrollIntoView();
  };
  if (props.game?.id) {
    return (
      <Link
        onClick={scroll}
        className="studio-image-container"
        to={toLaunchUrl("" + props.game.id, props.game.name, props.game.display)}
      >
        {props.children}
      </Link>
    );
  } else {
    return (
      <a
        className="studio-image-container"
        onClick={filterStudio}
      >
        {props.children}
      </a>
    );
  }
}

export const CasinoGames = () => {
  const dispatch = useAppDispatch();
  const currentPageId = useSelector((app: AppState) => getSelectedPageId(app));
  const loading = useSelector((app: AppState) => app.casino.loadingSelectedGames ?? false);
  const searching = useSelector((app: AppState) => isSearching(app));
  const selectedCategory = useSelector((app: AppState) => getSelectedCategory(app));
  const searchValue = useSelector((app: AppState) => app.casino.searchValue);
  const imageConfig = useSelector((app: AppState) => app.casino.lobby?.images);
  // Resolved once by the lobby thunk and stored beside the lobby, so this reads the same verdict the
  // games in the store were restyled against rather than re-sampling the feature flag mid-session.
  const enforcedStyle = useSelector((app: AppState) => app.casino.enforcedGameStyle);
  const { selectedProviders: selectedStudioIds, selectedFeatures: selectedTagIds } = useCasinoFilterParams();
  const gamesState = useSelector((state: AppState) => getFilteredGames(state, selectedStudioIds, selectedTagIds)) ?? [];
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const studios = useSelector((app: AppState) => app.casino.lobby?.studios ?? {});
  const mobile = useSelector((app: AppState) => app.settings.mobile) ?? false;
  // Captured once at mount for the same reason as eagerRowCount: a later resize must
  // never shrink the slice below tiles that are already mounted.
  const [initialPagerStop] = useState(() => initialPagerStopForViewport(mobile, selectedCategory?.itemView));
  const [pager, setPager] = useState<Pager>({ page: 0, start: 0, stop: initialPagerStop });
  const isFilterActiveBonusGames = useSelector(getIsFilterActiveBonusGames);
  const isFilterActive = useIsFilterParamsActive();
  const doLobbySearch = useDoLobbySearch();
  // Captured once at mount: a later viewport resize must never demote an
  // already-mounted row back to a placeholder — mounting is strictly add-only.
  const [eagerRowCount] = useState(() => Math.max(2, Math.ceil(window.innerHeight / ESTIMATED_ROW_HEIGHT_PX)));

  const locaction = useLocation();
  useEffect(() => {
    if (locaction.hash) {
      const id = locaction.hash.replace("#", "");
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          const yOffset = -30;
          const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: "smooth" });
        }
      }, 100);
    }
  }, [locaction.pathname, locaction.search, locaction.hash]);

  const contents = useSelector((app: AppState) => app.contentful.gameListSection);

  const load = (page: number) => {
    setPager((previous) => ({ page: page, start: 0, stop: nextPagerStop(previous.stop, page, initialPagerStop) }));
  };
  const hasMore = () => {
    const lastCategory = gamesState.games.length - 1;
    const hasMore = lastCategory >= 0 && pager.stop < gamesState.games[lastCategory].length;
    return hasMore;
  };

  function toStudioImage(gameState: GameState, studio?: CasinoStudio) {
    if (!studio) {
      return "";
    }
    let baseUrl = gameState.images?.provider?.styles?.main;
    if (baseUrl) {
      const studioNameId = studio.name?.toLowerCase().replace(/[^a-z0-9]/gi, "") ?? "";
      baseUrl = baseUrl.replaceAll("$studio", studioNameId);
      return baseUrl;
    }
  }

  function renderStudioCategory(cat: CasinoLobbyCategory, gameState: GameState, index: number, pageId: number, eagerRow: boolean) {
    const categoryStudios = gameState.categoryStudios?.find((c) => c.categoryId == cat.id);
    const categoriesName = cat.name?.replace(/\s+/g, "-").toLowerCase();

    return (
      <div key={"studio-cat-games-" + index}>
        <div
          key={index}
          className={`row games-list ${categoriesName}`}
        >
          <h5>
            <Translator
              defaultTranslation={cat.name}
              translations={mapToTranslations(cat.translations)}
            />
          </h5>
        </div>

        <ProgressiveGamesRow
          eager={eagerRow}
          rowClassName={"row games-list studio-images"}
          placeholderTileCount={categoryStudios?.links?.length ?? 0}
          mobileTiles={false}
          tileKind={"studio"}
        >
          <div className={"row games-list studio-images"}>
            {categoryStudios?.links?.map((l, i) => {
              const studioImageUrl = toStudioImage(gamesState, l.studio);
              const isImgix = studioImageUrl ? isImgixUrl(studioImageUrl) : false;

              return (
                <GameOrStudioLink
                  key={"gslink" + i}
                  game={l.game}
                  studio={l.studio}
                  pageId={pageId}
                >
                  <div className="content-overlay"></div>
                  {isImgix ? (
                    <ImgixImage
                      src={studioImageUrl}
                      className={"studio-image"}
                      alt={l.studio?.name}
                    />
                  ) : (
                    <FadeInImage
                      className={"studio-image"}
                      alt={l.studio?.name}
                      src={studioImageUrl}
                    />
                  )}
                  <div className="game-play-button">
                    <span className="click-to-play">
                      <Icon name="materialPlayCircleFilled" />
                    </span>
                  </div>
                </GameOrStudioLink>
              );
            })}
          </div>
        </ProgressiveGamesRow>
      </div>
    );
  }
  function renderContentCategory(cat: CasinoLobbyCategory, index: number, takeEagerRowSlot: () => boolean) {
    const content = contents?.find((c) => c.id == cat.contentKey);

    if (!content) {
      return <></>;
    }

    return (
      <ProgressiveGamesRow
        key={index}
        eager={takeEagerRowSlot()}
        rowClassName={"gameListSection"}
        placeholderTileCount={0}
        mobileTiles={false}
      >
        <GameListSectionComponent
          mobile={mobile}
          section={content}
          hoverPlayButton={true}
        />
      </ProgressiveGamesRow>
    );
  }

  if (loading) {
    return <LoadingCasinoGames />;
  }

  // Slots are handed out in render order, top to bottom, so holding an eager slot means
  // the row is within the first paint's reach. The counter is local to each render pass:
  // the same rows reclaim the same slots every time, and rows past the budget stay gated
  // until their own near-viewport flip.
  let progressiveRowIndex = 0;
  const takeEagerRowSlot = () => progressiveRowIndex++ < eagerRowCount;
  // On mobile a row is a horizontal scroller, so only the visible strip needs reserving;
  // desktop rows are wrapped grids where every tile occupies layout space.
  const placeholderTileCountFor = (sliceLength: number) => (mobile ? Math.min(MOBILE_SCROLLER_PLACEHOLDER_TILES, sliceLength) : sliceLength);

  const compactTile = (keyPrefix: string) => {
    const CompactTile = (game: CasinoGame) => (
      <CasinoGameThumbnail
        studios={studios}
        compact={true}
        favourite={gamesState.userFavouritedgames?.some((favourited) => favourited.id == game.id)}
        toggleFavourite={(toggled: CasinoGameInfo) => dispatch(toggleFavouriteGame(toggled, currentPageId))}
        updateSearchValue={(value) => doLobbySearch(value, currentPageId ?? -1)}
        key={keyPrefix + game.id}
        loggedIn={loggedIn}
        game={game}
      />
    );
    return CompactTile;
  };

  const favouriteTile = compactTile("favourites");
  const recentlyPlayedTile = compactTile("recently");

  return (
    <div className={"main-container"}>
      <div className={"container container-fluid"}>
        <div className={"casino-games-container"}>
          {gamesState.favourites && gamesState.favourites.length > 0 && (
            <>
              <div
                id="favourites"
                className={"row games-list favourites"}
              >
                <h2>{t("casino.favourites")}</h2>
              </div>
              <ProgressiveGamesRow
                eager={takeEagerRowSlot()}
                rowClassName={COMPACT_ROW_CLASS_NAME}
                placeholderTileCount={placeholderTileCountFor(gamesState.favourites.length)}
                mobileTiles={mobile}
                tileKind={"compact"}
              >
                {mobile ? (
                  <BudgetedScrollerRow
                    className={COMPACT_ROW_CLASS_NAME}
                    total={gamesState.favourites.length}
                    renderTile={(tileIndex) => favouriteTile(gamesState.favourites[tileIndex])}
                  />
                ) : (
                  <div className={COMPACT_ROW_CLASS_NAME}>{gamesState.favourites.map(favouriteTile)}</div>
                )}
              </ProgressiveGamesRow>
            </>
          )}
          {gamesState.games.length === 0 && searching && <div>{t("casino.game-not-found") + ": " + searchValue}</div>}
          {gamesState.games.flat().length === 0 && isFilterActiveBonusGames && <div>{t("casino.bonus-games-not-found")}</div>}
          {gamesState.recentlyPlayed && gamesState.recentlyPlayed.length > 0 && (
            <>
              <div
                id="recentlyPlayed"
                className={"row games-list title recentlyPlayed"}
              >
                <h2>{t("casino.recentlyPlayed")}</h2>
              </div>
              <ProgressiveGamesRow
                eager={takeEagerRowSlot()}
                rowClassName={COMPACT_ROW_CLASS_NAME}
                placeholderTileCount={placeholderTileCountFor(gamesState.recentlyPlayed.length)}
                mobileTiles={mobile}
                tileKind={"compact"}
              >
                {mobile ? (
                  <BudgetedScrollerRow
                    className={COMPACT_ROW_CLASS_NAME}
                    total={gamesState.recentlyPlayed.length}
                    renderTile={(tileIndex) => recentlyPlayedTile(gamesState.recentlyPlayed[tileIndex])}
                  />
                ) : (
                  <div className={COMPACT_ROW_CLASS_NAME}>{gamesState.recentlyPlayed.map(recentlyPlayedTile)}</div>
                )}
              </ProgressiveGamesRow>
            </>
          )}

          {gamesState.games.map((games, index) => {
            let gameList = games;
            const cat = gamesState.categories?.[index];
            const contentCat = cat?.categoryType == CasinoLobbyCategoryType.CONTENT && cat?.contentKey;
            const studioCat = cat?.categoryType === CasinoLobbyCategoryType.STUDIO_SELECTION;

            if (contentCat) {
              return renderContentCategory(cat, index, takeEagerRowSlot);
            } else if (studioCat) {
              return renderStudioCategory(cat, gamesState, index, currentPageId ?? -1, takeEagerRowSlot());
            }

            if (games.length == 0) {
              return (
                <div
                  style={{ display: "none" }}
                  key={"games-" + gamesState.categories?.[index]?.id}
                ></div>
              );
            }
            const lastCategory = index === gamesState.games.length - 1;
            let start = 0,
              stop = 0;
            const maxNrOfGames = gamesState?.categories?.[index]?.maxNrOfGames ?? MAX_NR_OF_GAMES_RENDERED;
            const isBeingFiltered = searching || isFilterActive || selectedCategory;

            let infiniteScroll = cat?.alwaysRenderVertically ?? false;
            if (isBeingFiltered) {
              infiniteScroll = true;
            }
            if (infiniteScroll && isBeingFiltered) {
              start = pager.start;
              stop = pager.stop;
            } else {
              start = 0;
              if (maxNrOfGames <= 0) {
                stop = Math.min(MAX_NR_OF_GAMES_RENDERED, games.length);
              } else {
                stop = Math.min(maxNrOfGames, games.length);
              }
            }

            // An enforced style pins every tile to one shape, so a per-category variant must not
            // re-point the row's images or re-shape its tiles against it.
            const imageVariant = enforcedStyle ? undefined : cat?.imgVariant;

            if (imageConfig?.enabled) {
              if (imageVariant && imageVariant != Style.main) {
                gameList = updateGamesWithImageUrl(studios, games, imageConfig?.game?.styles?.[imageVariant], imageVariant);
              }
            }
            let numberOfGamesInRow: number | null = null;
            if (cat?.itemView && cat?.itemView != null) {
              numberOfGamesInRow = cat?.itemView;
            }

            const categoryLink = "/casino/category/" + cat?.id + "/" + toSEOFriendlyString(cat?.name);
            const categoriesClass = gamesState.categories?.[index]?.name?.replace(/\s+/g, "-").toLowerCase();

            // Every rendered row consumes a slot — an unwrapped InfiniteScroll row still
            // occupies viewport space, so rows below it must not inherit its slot.
            const rowEager = takeEagerRowSlot();

            const rowGames = gameList?.slice(start, stop) ?? [];
            const categoryTile = (game: CasinoGame) => (
              <CasinoGameThumbnail
                numberOfGamesInRow={numberOfGamesInRow}
                variant={imageVariant}
                studios={studios}
                updateSearchValue={(value) => doLobbySearch(value, currentPageId ?? -1)}
                favourite={gamesState.userFavouritedgames?.some((favourited) => favourited.id == game.id)}
                toggleFavourite={(toggled) => dispatch(toggleFavouriteGame(toggled, currentPageId))}
                key={(gamesState.categories?.[index]?.id ?? "search") + "-" + game.id}
                loggedIn={loggedIn}
                game={game}
              />
            );

            const scroller = (
              <Scroller
                categoryName={categoriesClass}
                variant={imageVariant}
                infinite={infiniteScroll}
                hasMore={hasMore}
                load={load}
              >
                {rowGames.map(categoryTile)}
              </Scroller>
            );

            return (
              <div key={"games-" + gamesState.categories?.[index]?.id}>
                {(gamesState.games.length > 1 || index == 0) && (
                  <div className={`row games-list ${categoriesClass}`}>
                    <h2>
                      <Translator
                        defaultTranslation={gamesState.categories?.[index]?.name}
                        translations={mapToTranslations(gamesState.categories?.[index]?.translations)}
                      />
                      {!selectedCategory && cat?.id && (
                        <BrandLink
                          to={categoryLink}
                          className={"show-all"}
                        >
                          {t("casino.show-all")}
                        </BrandLink>
                      )}
                    </h2>
                  </div>
                )}
                {infiniteScroll ? (
                  scroller
                ) : (
                  <ProgressiveGamesRow
                    eager={rowEager}
                    rowClassName={staticGamesListClassName(imageVariant, categoriesClass)}
                    placeholderTileCount={placeholderTileCountFor(Math.max(stop - start, 0))}
                    mobileTiles={mobile}
                    tileStyle={numberOfGamesInRow != null ? computeCategoryStyle(numberOfGamesInRow) : undefined}
                  >
                    {mobile ? (
                      <BudgetedScrollerRow
                        className={staticGamesListClassName(imageVariant, categoriesClass)}
                        total={rowGames.length}
                        // Evaluated per render, not per resize: tiles restyle themselves when a
                        // resize crosses the large breakpoint, but the spacer keeps the basis
                        // from the last render until the parent re-renders. Only the reserved
                        // width lags briefly — mounted tiles are unaffected.
                        tileBasisPercent={configuredTileBasisPercent(numberOfGamesInRow) ?? undefined}
                        renderTile={(tileIndex) => categoryTile(rowGames[tileIndex])}
                      />
                    ) : (
                      scroller
                    )}
                  </ProgressiveGamesRow>
                )}
                {lastCategory && !infiniteScroll && maxNrOfGames <= 0 && (
                  <div className={"row"}>
                    <div className={"container show-all"}>
                      <BrandLink
                        to={categoryLink}
                        className={"btn btn-cta"}
                      >
                        {t("casino.show-all-games")}
                      </BrandLink>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default withRouter(CasinoGames);
