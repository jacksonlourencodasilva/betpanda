import { CSSProperties, ReactNode, useRef } from "react";
import { useNearViewport } from "../../core/hooks/useNearViewport";
import { tileClassName } from "./CasinoGameThumbnail";

/**
 * Which reserved-space shell a deferred row shows. "game" and "compact" mirror the two
 * real tile classes (`.casino-game` / `.casino-game.small`); "studio" mirrors the bare
 * studio link containers of a studio-selection row.
 */
export type PlaceholderTileKind = "game" | "compact" | "studio";

interface Props {
  eager: boolean;
  placeholderTileCount: number;
  rowClassName: string;
  mobileTiles: boolean;
  tileKind?: PlaceholderTileKind;
  tileStyle?: CSSProperties;
  children: ReactNode;
}

// One viewport of look-ahead: a row starts mounting while still a full screen away,
// so tiles are ready before the user reaches them without paying for the whole tab.
const NEAR_ROOT_MARGIN = "100% 0px";

// Resolved by the tile component itself, so a placeholder can never reserve space under
// different classes than the tile that replaces it.
const placeholderTileClass = (mobileTiles: boolean, tileKind: PlaceholderTileKind): string =>
  tileClassName({ mobile: mobileTiles, compact: tileKind === "compact" });

/**
 * Defers a games row's tile list until it is near the viewport, then swaps in the real
 * tiles — once, permanently. Until then it renders img-less placeholder tiles carrying
 * the exact classes of an unpainted real tile, so the reserved space (and therefore
 * layout) matches by construction while the row costs zero image requests. Titles and
 * anchors stay outside this wrapper: only the tile list block is gated.
 */
export const ProgressiveGamesRow = ({ eager, placeholderTileCount, rowClassName, mobileTiles, tileKind = "game", tileStyle, children }: Props) => {
  const placeholderRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(placeholderRef, { eager, rootMargin: NEAR_ROOT_MARGIN });

  if (near) {
    return <>{children}</>;
  }

  return (
    <div
      ref={placeholderRef}
      className={rowClassName}
      aria-hidden={true}
    >
      {Array.from({ length: placeholderTileCount }, (_, index) =>
        tileKind === "studio" ? (
          <div
            key={index}
            className={"studio-image-container"}
          />
        ) : (
          <div
            key={index}
            className={placeholderTileClass(mobileTiles, tileKind)}
            style={tileStyle}
          >
            <div className={"game-box"}>
              <div className={"content"}>
                <div className={"thumbnail thumb-bg"} />
              </div>
            </div>
          </div>
        ),
      )}
    </div>
  );
};
