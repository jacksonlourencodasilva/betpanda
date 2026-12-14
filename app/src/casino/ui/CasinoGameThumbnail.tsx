import { CSSProperties, useLayoutEffect, useRef, useState } from "react";
import "./CasinoGameThumbnail.scss";
import { useDispatch, useSelector } from "react-redux";
import { Dispatch } from "redux";
import { RouteComponentProps, withRouter } from "react-router-dom";
import { History } from "history";
import { CasinoGameInfo, CasinoGameInfo as CasinoGame, CasinoGameTranslation, CasinoStudio, Style, GameDisplay } from "../../http/protocol";
import { selectMobilePreviewGame } from "../../navigation/NavigationActions";
import { AppState } from "../../RootReducer";
import { WindowSize } from "../../settings/SettingsReducer";
import { getJackpotAmountByGame } from "../../selectors/casino-selectors";
import Translator, { Translation, getTranslation } from "../../Translator";
import { t } from "../../i18n";
import { prettyUrl } from "../../utils/UrlUtils";
import { ImgixImage } from "../../core/ui/molecules/ImgixImage/ImgixImage";
import { FadeInImage } from "../../core/ui/molecules/FadeInImage/FadeInImage";
import { isImgixUrl } from "../../core/utils/imgixUtils";
import { getContainer } from "../../ioc/IOCSetup";
import { GameThumbnailFallback } from "../../core/ui/atoms/GameThumbnailFallback/GameThumbnailFallback";
import { showsFallbackThumbnail } from "../enforcedGameStyle";
import { thumbnailOrientation } from "../../core/ui/atoms/GameThumbnailFallback/thumbnailOrientation";
import { fallbackOverrideUrl } from "../../core/ui/atoms/GameThumbnailFallback/fallbackOverride";
import { Icon } from "../../core/ui/atoms/Icon/Icon";

interface Props extends RouteComponentProps {
  game: CasinoGame;
  isMobile?: boolean;
  variant?: Style;
  numberOfGamesInRow?: number | null;
  loggedIn?: boolean;
  updateSearchValue: (str: string) => void;
  favourite?: boolean;
  toggleFavourite: (game: CasinoGameInfo) => void;
  compact?: boolean;
  studios?: { [p: string]: CasinoStudio };
}

const launchGame = (e: React.MouseEvent<HTMLDivElement>, props: Props, dispatch: Dispatch) => {
  if (props.isMobile) {
    dispatch(selectMobilePreviewGame(props.game));
    return;
  }
  if ((e.target as Element).closest(".favourite-container")) {
    return;
  }

  if (props.updateSearchValue) {
    props.updateSearchValue("");
  }
  launch(props.game, props.loggedIn, props.history);
};
export const launch = (game?: CasinoGameInfo, loggedIn?: boolean, history?: History) => {
  if (game?.name && game?.display == GameDisplay.EMBEDDED) {
    history?.push(`/originals/${prettyUrl(game.name)}`);
  } else if (game?.name) {
    let fun = "";
    if (!loggedIn && game.playForFun) {
      fun = "/fun";
    }
    history?.push(`/casino/play/${game.id}/${prettyUrl(game.name)}${fun}`);
  }
};
export const launchMobile = (game?: CasinoGameInfo, playForFun?: boolean, history?: History) => {
  if (game?.name && game?.display == GameDisplay.EMBEDDED) {
    history?.push(`/originals/${prettyUrl(game.name)}`);
  } else if (game?.name) {
    let fun = "";
    if (game.playForFun && playForFun) {
      fun = "/fun";
    }
    history?.push(`/casino/play/${game.id}/${prettyUrl(game.name)}${fun}`);
  }
};
/**
 * The class list a tile renders with. Exported so anything reserving space for a tile
 * that has not mounted yet resolves the same classes the real tile will use, instead of
 * repeating them and drifting when they change.
 */
export const tileClassName = (options: { compact?: boolean; mobile?: boolean }): string => {
  if (options.mobile) {
    return "casino-game mobile";
  }
  return options.compact ? "casino-game small" : "casino-game";
};

export function mapTranslations(g?: CasinoGame): Translation[] {
  if (!g || !g.translations) {
    return [];
  }
  return g.translations.map((t: CasinoGameTranslation) => ({ lng: t.language, value: t.imageUrl }));
}

/**
 * The active locale's value for a translatable game field, falling back to the default.
 *
 * Field-agnostic on purpose: the locale read and the fallback chain are the same for every
 * translatable field, and a second copy of them is a second place a locale switch can be missed.
 */
function inActiveLocale(defaultValue?: string, translations?: Translation[]): string | undefined {
  const selectedLanguage = getContainer().getSettingsService().getActiveLocale().code;
  return getTranslation(selectedLanguage, defaultValue, translations);
}

export function getTranslatedImageUrl(defaultUrl?: string, translations?: Translation[]): string | undefined {
  return inActiveLocale(defaultUrl, translations);
}

export function mapNameTranslations(game?: CasinoGame): Translation[] {
  return (game?.translations ?? []).map((translation: CasinoGameTranslation) => ({ lng: translation.language, value: translation.name }));
}

/**
 * The game's name in the active locale, as a string.
 *
 * The overlay renders the same thing through the `Translator` component; the stand-in needs it as
 * a value it can pass down, so it resolves through the function form rather than duplicating the
 * fallback chain.
 */
export function getTranslatedGameName(game?: CasinoGame): string | undefined {
  return inActiveLocale(game?.name, mapNameTranslations(game));
}

const TILE_ASPECT_PROPERTY = "--casino-games-list-tile-aspect";
const TILE_PLACEHOLDER_PROPERTY = "--casino-game-tile-placeholder-height";

const calculatePercentage = (val: number): string => {
  return (100 / val).toFixed(4);
};

// Operators configure games-per-row for large screens; below the large breakpoint the
// layout shows half as many, so each tile is twice as wide.
const responsiveGamesPerRow = (configuredPerRow: number): number =>
  window.innerWidth >= WindowSize.WIDTH_LG ? configuredPerRow : Math.floor(configuredPerRow / 2);

const computeCategoryLayout = (gamesPerRow: number) => {
  const percentage = calculatePercentage(gamesPerRow);
  return {
    flex: `0 0 ${percentage}%`,
    maxWidth: `${percentage}%`,
  };
};

/**
 * The flex-basis percentage a configured category gives each tile, as a number.
 * Shares its derivation with computeCategoryStyle so anything sized relative to the
 * tiles (e.g. a scroll-extent spacer) can never drift from the tiles' own width math.
 * Null when the category carries no per-row configuration — the stylesheet's basis
 * applies then.
 */
export const configuredTileBasisPercent = (configuredPerRow?: number | null): number | null => {
  if (configuredPerRow == null || typeof window === "undefined") {
    return null;
  }
  const basis = Number(calculatePercentage(responsiveGamesPerRow(configuredPerRow)));
  // A games-per-row of 1 halves to zero below the large breakpoint, making the basis
  // infinite. The style path emits that invalid value on purpose (the browser discards
  // it and the stylesheet width wins), but a batch-sizing consumer would compute a
  // zero-tile batch and mount nothing — report "not configured" so callers use the
  // same stylesheet fallback the browser does.
  return Number.isFinite(basis) ? basis : null;
};

export const computeCategoryStyle = (configuredPerRow?: number | null): CSSProperties => {
  if (configuredPerRow == null || typeof window === "undefined") {
    return {};
  }

  return computeCategoryLayout(responsiveGamesPerRow(configuredPerRow));
};

// The ratio the stylesheet is currently applying to this tile's thumbnail. Returns null when
// absent so the caller leaves the stylesheet's own placeholder default alone — a fallback
// here would duplicate the ratio SCSS already owns.
export const readTileAspect = (tile: HTMLElement): number | null => {
  const declared = getComputedStyle(tile).getPropertyValue(TILE_ASPECT_PROPERTY);
  const ratio = Number.parseFloat(declared);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
};

// `contentBoxSize` is optional-chained despite the lib type declaring it required: Safari shipped
// ResizeObserver a release before that field, and `contentRect` is the reading that has always
// been there.
export const contentWidthOf = (entry: ResizeObserverEntry): number => entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;

// Null means "no opinion — leave the stylesheet default", which is the right answer both before
// layout settles and on a tile no ratio is declared for.
export const placeholderHeightFor = (contentWidth: number, aspect: number | null): number | null =>
  contentWidth > 0 && aspect != null ? Math.round(contentWidth * aspect) : null;

export const CasinoGameThumbnail = (props: Props) => {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  const dispatch = useDispatch();
  const configuredPerRow = props.numberOfGamesInRow ? props.numberOfGamesInRow : null;
  const [style, setStyle] = useState(() => computeCategoryStyle(configuredPerRow));
  const tileRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const updateStyle = () => {
      setStyle(computeCategoryStyle(configuredPerRow));
    };

    updateStyle();
    window.addEventListener("resize", updateStyle);

    return () => {
      window.removeEventListener("resize", updateStyle);
    };
  }, [configuredPerRow]);

  // `content-visibility: auto` skips a tile's children but still lays out the tile itself, so its
  // own content box is the one width that already accounts for the capped row container and the
  // tile's percentage padding. The viewport and a column count only agree with it below 576px,
  // where the container happens to span the full width.
  useLayoutEffect(() => {
    const tile = tileRef.current;
    if (!tile || typeof ResizeObserver === "undefined") {
      return;
    }

    let written: number | null = null;
    const observer = new ResizeObserver((entries) => {
      // Single observed target, so a single entry.
      const [entry] = entries;
      if (!entry) {
        return;
      }
      const contentWidth = contentWidthOf(entry);
      // Read the ratio here rather than once outside the callback: the box is observed in both
      // dimensions, so for a painted tile a breakpoint that swaps the ratio moves the painted
      // height and delivers an entry even when the width has not changed. Caching would miss that.
      // A tile still skipped by content-visibility is the exception — its height *is* the reserved
      // size, so nothing moves, no entry arrives, and its ratio stays stale until it first paints;
      // bounded by the gap between the two portrait ratios, and self-correcting on paint.
      const height = placeholderHeightFor(contentWidth, readTileAspect(tile));
      if (height == null) {
        // The stylesheet default stands: over-reserving beats collapsing the row to nothing.
        return;
      }
      // The property feeds contain-intrinsic-size, so writing it resizes the observed box.
      // Writing only on change keeps that from cycling.
      if (height !== written) {
        written = height;
        tile.style.setProperty(TILE_PLACEHOLDER_PROPERTY, `${height}px`);
      }
    });

    observer.observe(tile);
    return () => observer.disconnect();
  }, []);

  const jackpot = useSelector((app: AppState) => getJackpotAmountByGame(app, props.game.id ?? -1));
  // Resolved once per lobby payload and stored beside it, so every tile in a render agrees on the
  // verdict rather than each re-sampling a flag that can flip mid-session.
  const enforcedStyle = useSelector((app: AppState) => app.casino.enforcedGameStyle);
  const imageUrl = getTranslatedImageUrl(props.game.imageUrl, mapTranslations(props.game));
  const isImgix = imageUrl ? isImgixUrl(imageUrl) : false;
  // Keyed on the url rather than a boolean, so a recorded failure can never outlive the picture it
  // belongs to: the verdict is re-read per url instead of persisting across whatever game arrives.
  const [failedUrl, setFailedUrl] = useState<string | undefined>(undefined);
  const imageFailed = imageUrl != null && failedUrl === imageUrl;
  // The map is keyed by the id as a string, so the lookup has to stringify to match.
  const studioName = props.studios?.[String(props.game.studioId)]?.name;
  const fallbackOrientation = thumbnailOrientation(enforcedStyle?.width, enforcedStyle?.height);

  return (
    <div
      ref={tileRef}
      style={style}
      className={tileClassName({ mobile: isMobile, compact: props.compact })}
    >
      <div className={"game-box"}>
        <div
          className="content"
          onClick={(e) => launchGame(e, { ...props, isMobile: isMobile }, dispatch)}
        >
          <div className={"content-overlay"}></div>
          <div className={"thumbnail thumb-bg"}>
            {imageUrl &&
              (isImgix ? (
                <ImgixImage
                  src={imageUrl}
                  alt={props.game.name || t("profile.settings.game-thumbnail-alt", undefined, "Game thumbnail")}
                  className="thumbnail-image"
                  objectFit="fill"
                  onError={() => setFailedUrl(imageUrl)}
                />
              ) : (
                <FadeInImage
                  src={imageUrl}
                  alt={props.game.name || t("profile.settings.game-thumbnail-alt", undefined, "Game thumbnail")}
                  className="thumbnail-image"
                  objectFit="fill"
                  onError={() => setFailedUrl(imageUrl)}
                />
              ))}
            {showsFallbackThumbnail(imageUrl, enforcedStyle, imageFailed) && (
              <GameThumbnailFallback
                gameName={getTranslatedGameName(props.game)}
                studioName={studioName}
                orientation={fallbackOrientation}
                overrideImageUrl={fallbackOverrideUrl(fallbackOrientation, enforcedStyle?.fallbackImages)}
              />
            )}
            <div className={"play-now"}>
              <div className={"game-description"}>
                <div className={"game-text-container"}>
                  <div className={"content game-name"}>
                    {props.game && props.game.name && (
                      <Translator
                        defaultTranslation={props.game.name}
                        translations={mapNameTranslations(props.game)}
                      />
                    )}
                  </div>
                  <div className={"meta"}>
                    <div className={"provider"}>{studioName}</div>
                  </div>
                </div>

                <div
                  className={"favourite-container"}
                  onClick={() => props.game && props.game.id && props.toggleFavourite && props.toggleFavourite(props.game)}
                >
                  <a
                    className={"favourite" + (props.favourite ? " selected" : "")}
                    role="button"
                    aria-label={t("casino.favourite-toggle", undefined, "Favourite")}
                    aria-pressed={!!props.favourite}
                    data-testid="casino-game-favourite-toggle"
                  >
                    <Icon name={props.favourite ? "materialFavorite" : "materialFavoriteBorder"} />
                  </a>
                </div>
              </div>
              <div className={"game-play-button"}>
                <span className={"click-to-play"}>
                  <Icon name="materialPlayCircleFilled" />
                </span>
              </div>
            </div>
          </div>
          {jackpot && (
            <div className={"jackpot-container"}>
              <div className={"jackpot-amount"}>{jackpot}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default withRouter(CasinoGameThumbnail);
