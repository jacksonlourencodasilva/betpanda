import { FeatureFlags } from "../core/feature-flags/FeatureFlags";
import { FeatureFlagsService } from "../core/feature-flags/FeatureFlagService";
import { CentralImagesConfig, FallbackImages, Style } from "../http/protocol";

// Marker the casino stylesheet keys its enforced-ratio rules off, written on the document element so
// tiles rendered outside a games row (the in-game login-to-play tile) resolve the ratio too.
const ENFORCED_STYLE_CLASS = "casino-enforced-style";

// Unitless height/width; the stylesheet multiplies it out into a padding-top percentage.
const TILE_ASPECT_PROPERTY = "--casino-enforced-tile-aspect";

/** The operator-enforced thumbnail style, with the pixel size its aspect ratio derives from. */
export interface ResolvedGameStyle {
  style: Style;
  width: number;
  height: number;
  /**
   * The style's image url template. Only the image rewrite reads it, and that runs before the
   * verdict reaches the store, so it rides here to make the verdict indivisible rather than because
   * every consumer needs it: a style with no template collapses the whole verdict to null instead of
   * failing downstream once the ratio is already published.
   */
  template: string;
  /** The brand's own stand-in artwork, per orientation. Never an input to the verdict — see below. */
  fallbackImages?: FallbackImages;
}

/**
 * The single place the client reads the server's enforced-style verdict. The server owns the
 * fail-closed rule (a configured style with no usable size or no url template resolves to nothing)
 * and only emits a verdict once it holds, so re-deriving it here would be a second implementation
 * of it. Resolve once per lobby payload and pass the result on — every extra call is another sample
 * of a flag that can flip mid-session, and two samples can disagree.
 *
 * Two conjuncts remain client-side: the feature flag, and the central-images master switch. The
 * latter is not redundant — `Games` is a static nested class server-side with no reference to its
 * parent, so a verdict is emitted even when central images are switched off wholesale, exactly as
 * the raw style templates are emitted and then guarded on `enabled` at every read.
 */
export const resolveEnforcedGameStyle = (images?: CentralImagesConfig): ResolvedGameStyle | null => {
  if (!FeatureFlagsService.getInstance().isFeatureEnabled(FeatureFlags.CASINO_ENFORCED_THUMBNAIL_STYLE)) {
    return null;
  }
  if (!images?.enabled) {
    return null;
  }
  const verdict = images.game?.enforcedStyle;
  if (!verdict?.style || !verdict.width || !verdict.height || verdict.width <= 0 || verdict.height <= 0) {
    return null;
  }
  // The url template the rewrite runs on is picked up here, at the one read of the payload, rather
  // than looked up again where the rewrite happens. A server that emits a verdict always has one, so
  // this is not the fail-closed rule a second time; it is what keeps an unusable verdict from being
  // half-applied — withdrawing it downstream would leave the tiles already shaped for a style whose
  // images were never re-pointed at it.
  const template = images.game?.styles?.[verdict.style];
  if (!template) {
    return null;
  }
  // Never consulted by any guard above: an override is decoration over artwork already there, so a
  // brand with one unreachable url must lose that url alone. Withdrawing the enforced style over it
  // would strip the ratio from every tile in a lobby already shaped for that style.
  return { style: verdict.style, width: verdict.width, height: verdict.height, template, fallbackImages: images.game?.["fallback-images"] };
};

/**
 * Publishes the enforced style's height-over-width ratio to the stylesheet, or withdraws it. Takes
 * the already-resolved verdict rather than the payload so the caller keeps ownership of the single
 * resolve. Written imperatively rather than from an effect because the ratio arrives in the lobby
 * payload: a hook would land in the same commit as the first tile render, and React runs child
 * layout effects before parent ones.
 */
export const publishEnforcedTileAspect = (enforced: ResolvedGameStyle | null): void => {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  if (enforced === null) {
    root.classList.remove(ENFORCED_STYLE_CLASS);
    root.style.removeProperty(TILE_ASPECT_PROPERTY);
    return;
  }
  root.classList.add(ENFORCED_STYLE_CLASS);
  root.style.setProperty(TILE_ASPECT_PROPERTY, String(enforced.height / enforced.width));
};

/**
 * Whether the thumbnail box shows the stand-in instead of artwork.
 *
 * Only when a style is enforced: a page that enforces nothing never shows the stand-in. A failed
 * image is gated on enforcement too, which is why it is tested here and not at the call site.
 *
 * A url that does not resolve leaves the same nothing behind as one the server never sent, and the
 * player cannot tell the two apart, so neither does the tile.
 */
export const showsFallbackThumbnail = (imageUrl: string | undefined, enforced: ResolvedGameStyle | null | undefined, imageFailed = false): boolean =>
  enforced != null && (!imageUrl || imageFailed);
