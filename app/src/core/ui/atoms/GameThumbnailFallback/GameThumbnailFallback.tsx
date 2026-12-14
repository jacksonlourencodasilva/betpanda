import { useState } from "react";
import "./GameThumbnailFallback.scss";
import { Heading, HeadingSize } from "../Heading/Heading";
import { Text, TextSize } from "../Text/Text";
import { GameThumbnailOrientation } from "./thumbnailOrientation";

export interface GameThumbnailFallbackProps {
  /** Already localized — a raw `game.name` here would serve one language everywhere. */
  gameName?: string;
  studioName?: string;
  /** Both compositions are drawn for their own proportions; neither stretches. */
  orientation: GameThumbnailOrientation;
  /** The operator's own artwork for this orientation, when the brand configured any. */
  overrideImageUrl?: string;
}

/**
 * Steps from the platform's type scale rather than sizes of their own, so an operator retuning the
 * scale retunes these with it. Smaller than the design draws them, because the design is drawn
 * against the source image's frame and a rendered tile is under half its size.
 */
const NAME_SIZE: HeadingSize = "xs";
const STUDIO_SIZE: TextSize = "s";

/**
 * Stand-in for a game with no artwork in the operator-enforced thumbnail style. Declares no ratio —
 * the enforced ratio belongs to the box — and fills whatever it is placed in.
 *
 * Labels sit bottom-centered because that is where a real thumbnail carries them: the enforced
 * styles overlay the studio name there through imgix, so labelling elsewhere would read as the odd
 * tile out rather than as a placeholder.
 */
export const GameThumbnailFallback = ({ gameName, studioName, orientation, overrideImageUrl }: GameThumbnailFallbackProps) => {
  // Which url failed, not that one did: a brand that re-points its artwork would otherwise stay
  // suppressed behind a verdict recorded against the url it replaced.
  const [failedUrl, setFailedUrl] = useState<string | undefined>(undefined);
  const showsOverride = overrideImageUrl != null && failedUrl !== overrideImageUrl;

  return (
    <div className={`game-thumbnail-fallback game-thumbnail-fallback--${orientation}`}>
      {/* Decorative: it carries no information the labels below do not. */}
      <div
        className="game-thumbnail-fallback__artwork"
        data-testid="game-thumbnail-fallback-artwork"
        aria-hidden="true"
      />
      {/* Layered over Nano's artwork rather than replacing it, so a url that never resolves needs no
          source swap to recover: hiding this uncovers what is already painted underneath, and the
          tile is never momentarily empty. Decorative, like the plate — it carries nothing the labels
          do not. */}
      {showsOverride && (
        <img
          className="game-thumbnail-fallback__override"
          data-testid="game-thumbnail-fallback-override"
          src={overrideImageUrl}
          alt=""
          aria-hidden="true"
          onError={() => setFailedUrl(overrideImageUrl)}
        />
      )}
      {/* Readable, unlike the artwork. On the profile modal the studio name is nowhere else in the
          DOM — the overlay prints only the title — so hiding these would put the field this block
          is given behind a wall for assistive tech. The cost is that a surface printing the title
          of its own announces it twice; the studio not being announced at all is the worse half. */}
      {(gameName || studioName) && (
        <div className="game-thumbnail-fallback__labels">
          {gameName && (
            <Heading
              as="span"
              size={NAME_SIZE}
              className="game-thumbnail-fallback__name"
            >
              {gameName}
            </Heading>
          )}
          {/* Omitted rather than empty: a blank line would sit under a name that is already the
              last thing in the box. */}
          {studioName && (
            <Text
              as="span"
              size={STUDIO_SIZE}
              className="game-thumbnail-fallback__studio"
            >
              {studioName}
            </Text>
          )}
        </div>
      )}
    </div>
  );
};
