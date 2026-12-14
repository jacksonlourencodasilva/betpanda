/** Which of the two placeholder compositions a box of these proportions takes. */
export type GameThumbnailOrientation = "portrait" | "landscape";

/**
 * The orientation of a thumbnail box, from the pixel size that gives it its shape.
 *
 * Read from a published size rather than measured off the rendered element: the stand-in has to
 * pick its artwork in the same commit it first paints, and a measurement is only available after
 * one. A square box resolves to landscape, the composition that degrades the more gracefully of the
 * two when the box is not the shape it was drawn for.
 *
 * Lives here rather than with the lobby's enforced-style helpers because `core/` cannot depend on a
 * feature, and some callers render where the lobby never loads.
 */
export const thumbnailOrientation = (width?: number, height?: number): GameThumbnailOrientation =>
  width && height && height > width ? "portrait" : "landscape";
