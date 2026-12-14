import { useState } from "react";
import { useHistory } from "react-router";
import { FallbackImages, PlayerProfileTopGame } from "../../../http/protocol";
import { t } from "../../../i18n";
import { prettyUrl } from "../../../utils/UrlUtils";
import { ImgixImage } from "../../../core/ui/molecules/ImgixImage/ImgixImage";
import { FadeInImage } from "../../../core/ui/molecules/FadeInImage/FadeInImage";
import { ImageContainer } from "../../../core/ui/atoms/ImageContainer/ImageContainer";
import { GameThumbnailFallback } from "../../../core/ui/atoms/GameThumbnailFallback/GameThumbnailFallback";
import { thumbnailOrientation } from "../../../core/ui/atoms/GameThumbnailFallback/thumbnailOrientation";
import { fallbackOverrideUrl } from "../../../core/ui/atoms/GameThumbnailFallback/fallbackOverride";
import { isImgixUrl } from "../../../core/utils/imgixUtils";
import "./ProfileGameThumbnail.scss";

interface ProfileGameThumbnailProps {
  game: PlayerProfileTopGame;
  /**
   * The brand's own stand-in artwork. Handed down rather than read from the casino store, which
   * this surface renders without.
   */
  fallbackImages?: FallbackImages;
}

/**
 * Whether the tile shows the neutral stand-in instead of an empty box.
 *
 * A profile renders on pages where the casino lobby, and with it the image configuration, never
 * loads, so the payload's own dimensions are this surface's only witness of an enforced style: the
 * server sends the pair exactly when its config enforces one. A missing url alongside them means
 * "this game has no image in that style" rather than a game with no artwork at all, and since the
 * stand-in has no shape of its own the same dimensions are what give it a box to fill.
 *
 * Deliberately not the lobby's `showsFallbackThumbnail`, which gates on a resolved verdict carrying
 * the client-side feature flag. The server reads no flag, so on this surface the ratio and the
 * stand-in answer to the one signal there is and cannot half-apply.
 *
 * The failed-image case sits outside the dimensions gate, unlike the lobby's, because a url the
 * server sent is itself witness that the game has an image in the enforced style — the dimensions
 * only have to answer for a game that was sent none, and a tile that was reserved no shape is
 * better filled than left as a hole.
 */
export const showsProfileFallbackThumbnail = (game: PlayerProfileTopGame, imageFailed = false): boolean =>
  imageFailed || (!game.imageUrl && game.imageWidth != null && game.imageHeight != null);

export function ProfileGameThumbnail({ game, fallbackImages }: ProfileGameThumbnailProps) {
  const history = useHistory();
  const imageUrl = game.imageUrl;
  const isImgix = imageUrl ? isImgixUrl(imageUrl) : false;

  // Remembering which url failed rather than that one did lets a tile recover on its own when the
  // game under it changes: the recorded url stops matching and the stand-in steps back out. A bare
  // boolean would survive that swap and hide the new game's picture.
  const [failedUrl, setFailedUrl] = useState<string | undefined>(undefined);
  const imageFailed = imageUrl != null && failedUrl === imageUrl;
  // From the payload's own dimensions rather than the lobby's verdict, for the same reason the gate
  // above reads them: this surface renders without the lobby.
  const fallbackOrientation = thumbnailOrientation(game.imageWidth, game.imageHeight);

  const handleClick = () => {
    if (game.gameId && game.name) {
      history.push(`/casino/play/${game.gameId}/${prettyUrl(game.name)}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      className="profile-game-thumbnail"
      role="button"
      tabIndex={0}
      aria-label={
        game.name
          ? t("profile.settings.gameThumbnailPlay", { name: game.name }, `Play ${game.name}`)
          : t("profile.settings.gameThumbnailPlayFallback", undefined, "Play game")
      }
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="profile-game-thumbnail__image-wrapper">
        {/* No dimensions means no container and no imposed ratio, so the picture keeps its own
            proportions and nothing painted into it — a game's title included — is cut away. */}
        <ImageContainer
          className="profile-game-thumbnail__image-box"
          data-testid="profile-game-thumbnail-image-box"
          width={game.imageWidth}
          height={game.imageHeight}
        >
          {/* `cover` is inert while the box is the picture's own shape; inside a box carrying a
              ratio it degrades a mis-configured size to a crop rather than a distortion. */}
          {imageUrl &&
            (isImgix ? (
              <ImgixImage
                src={imageUrl}
                alt={game.name || t("profile.settings.game-thumbnail-alt", undefined, "Game thumbnail")}
                objectFit="cover"
                onError={() => setFailedUrl(imageUrl)}
              />
            ) : (
              <FadeInImage
                src={imageUrl}
                alt={game.name || t("profile.settings.game-thumbnail-alt", undefined, "Game thumbnail")}
                objectFit="cover"
                onError={() => setFailedUrl(imageUrl)}
              />
            ))}
          {/* Without this the box keeps its reserved shape and paints nothing inside it, a hole in
              a grid that is otherwise uniform. */}
          {showsProfileFallbackThumbnail(game, imageFailed) && (
            <GameThumbnailFallback
              gameName={game.name}
              studioName={game.studioName}
              orientation={fallbackOrientation}
              overrideImageUrl={fallbackOverrideUrl(fallbackOrientation, fallbackImages)}
            />
          )}
        </ImageContainer>
        <div className="profile-game-thumbnail__overlay">
          <div className="profile-game-thumbnail__play-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          {game.name && <span className="profile-game-thumbnail__name">{game.name}</span>}
        </div>
      </div>
    </div>
  );
}
