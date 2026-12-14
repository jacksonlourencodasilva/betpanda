import { FallbackImages } from "../../../../http/protocol";
import { GameThumbnailOrientation } from "./thumbnailOrientation";

/**
 * The operator's own artwork for a box of these proportions, or nothing. The two orientations are
 * configured independently, so a brand that supplied only one keeps Nano's artwork on the other.
 *
 * A blank string counts as unconfigured: it reaches an `img` as a relative url, which the browser
 * resolves against the current page and paints the document's own bytes into the tile instead of
 * failing cleanly. The document is operator-edited free text, so a non-string reaches here too.
 */
export const fallbackOverrideUrl = (orientation: GameThumbnailOrientation, images?: FallbackImages): string | undefined => {
  const url = images?.[orientation];
  if (typeof url !== "string") {
    return undefined;
  }
  const trimmed = url.trim();
  return trimmed ? trimmed : undefined;
};
