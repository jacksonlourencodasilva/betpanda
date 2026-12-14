import { ReactNode, RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useNearViewport } from "../../core/hooks/useNearViewport";

interface Props {
  /** How many tiles the row holds in total. */
  total: number;
  /**
   * Flex-basis percentage of one tile, for categories that configure a games-per-row —
   * the same value `computeCategoryStyle` writes onto each tile inline. Omit when the
   * category configures none and the stylesheet sizes the tiles: the row's own
   * `--casino-scroller-tile-basis` is then read instead. Either way the spacer must
   * multiply exactly what the tiles use, or the row's scroll extent drifts from its
   * fully-mounted width.
   */
  tileBasisPercent?: number;
  /** The horizontally scrolling row element the tiles live in. */
  scrollerRef: RefObject<HTMLElement>;
  renderTile: (index: number) => ReactNode;
}

// One scroller-width of look-ahead to the right: the next batch mounts while still a
// full strip away, so tiles are ready before the user scrolls to them.
const EXTEND_ROOT_MARGIN = "0px 100% 0px 0px";

// Stands in for the edge margin the stylesheet gives the row's final tile: while the
// spacer is the last child that rule cannot match a tile, so the spacer carries the
// margin itself to keep the reserved scroll extent exact. Read from the row rather than
// duplicated, so retheming the margin moves the reservation with it.
const SCROLLER_EDGE_MARGIN_PROPERTY = "--casino-scroller-edge-margin";
const SCROLLER_TILE_BASIS_PROPERTY = "--casino-scroller-tile-basis";

const readEdgeMargin = (scroller: Element | null): string =>
  (scroller && getComputedStyle(scroller).getPropertyValue(SCROLLER_EDGE_MARGIN_PROPERTY).trim()) || "0px";

// Width the stylesheet gives a tile, for rows whose category configures none. Only
// consulted in that case: a configured category styles its tiles inline, and an inline
// width beats the stylesheet, so reading the row here would reserve against a value the
// tiles do not use.
const STYLESHEET_BASIS_FALLBACK_PERCENT = 45;

const readStylesheetBasisPercent = (scroller: Element | null): number => {
  if (!scroller) {
    return STYLESHEET_BASIS_FALLBACK_PERCENT;
  }
  const declared = Number.parseFloat(getComputedStyle(scroller).getPropertyValue(SCROLLER_TILE_BASIS_PROPERTY));
  return Number.isFinite(declared) && declared > 0 ? declared : STYLESHEET_BASIS_FALLBACK_PERCENT;
};

// Two visible strips' worth of tiles per batch — enough that the first extension is
// already mounted before the initially visible strip is scrolled past.
const batchSize = (tileBasisPercent: number): number => 2 * Math.ceil(100 / tileBasisPercent);

// Percentages here are products of an already-rounded basis, so trimming float noise
// back to the basis' own precision adds no drift of its own.
const asPercentString = (value: number): string => `${Number(value.toFixed(4))}%`;

/**
 * Marks the current end of the mounted range. Keyed by the mounted count in the parent,
 * so every extension mounts a fresh instance whose near-viewport flag starts unarmed —
 * the sticky hook can then request the *next* batch when this new end approaches.
 * Without IntersectionObserver the hook reports near immediately and each sentinel
 * requests one batch per effect flush, so the row still mounts fully, one bounded step
 * at a time, and settles once the parent stops rendering a sentinel.
 */
const ExtensionSentinel = ({ root, onNear }: { root: Element | null; onNear: () => void }) => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(sentinelRef, { root, rootMargin: EXTEND_ROOT_MARGIN });

  useEffect(() => {
    if (near) {
      onNear();
    }
  }, [near, onNear]);

  return (
    <div
      ref={sentinelRef}
      aria-hidden={true}
      style={{ flex: "0 0 auto", width: 0 }}
    />
  );
};

/**
 * Bounds how many tiles of a horizontal scroller row are mounted, extending strictly
 * add-only as the user scrolls the row. Renders the first tiles, a sentinel that
 * triggers the next batch when it nears the visible strip, and a spacer reserving the
 * unmounted remainder's exact width — so the row's scroll extent (and scrollbar) never
 * changes as batches mount. Sentinel and spacer are bare divs: tile classes on them
 * would pick up tile sizing and gutters and break the reservation math.
 */
export const HorizontalTileBudget = ({ total, tileBasisPercent, scrollerRef, renderTile }: Props) => {
  // The scroller element surrounds this component, so its ref is unfilled during the
  // first render pass — and a layout effect cannot help, because React attaches a
  // parent's ref only after its children's layout effects run. So the first frame of an
  // unconfigured row reserves from the fallback basis, which is the stylesheet's own
  // value; a retheme that changes the property would be one frame late here.
  const [scrollerElement, setScrollerElement] = useState<Element | null>(null);
  const basisPercent = tileBasisPercent ?? readStylesheetBasisPercent(scrollerElement);
  const [mountedCount, setMountedCount] = useState(() => Math.min(total, batchSize(tileBasisPercent ?? STYLESHEET_BASIS_FALLBACK_PERCENT)));

  useEffect(() => {
    setScrollerElement(scrollerRef.current);
  }, [scrollerRef]);

  const extend = useCallback(() => {
    setMountedCount((current) => Math.min(total, current + batchSize(basisPercent)));
  }, [total, basisPercent]);

  const visibleCount = Math.min(mountedCount, total);
  const remainingCount = total - visibleCount;
  const spacerPercent = asPercentString(remainingCount * basisPercent);

  return (
    <>
      {Array.from({ length: visibleCount }, (_, index) => renderTile(index))}
      {remainingCount > 0 && (
        <>
          <ExtensionSentinel
            key={visibleCount}
            root={scrollerElement}
            onNear={extend}
          />
          <div
            aria-hidden={true}
            style={{
              flex: `0 0 ${spacerPercent}`,
              maxWidth: spacerPercent,
              marginRight: readEdgeMargin(scrollerElement),
            }}
          />
        </>
      )}
    </>
  );
};
