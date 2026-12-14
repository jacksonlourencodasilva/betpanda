import clsx from "clsx";
import { Link } from "react-router-dom";
import { GameSliderHoverEffect, ImageObject } from "../../contenful/types";
import { useAppSelector } from "../../RootReducer";
import { getCasinoGameById } from "../../selectors/casino-selectors";
import { toLaunchUrl } from "../../utils/UrlUtils";
import { FadeInImage } from "../../core/ui/molecules/FadeInImage/FadeInImage";
import { ImageContainer } from "../../core/ui/atoms/ImageContainer/ImageContainer";

export interface GameSliderItemProps {
  name: string;
  backgroundImage: ImageObject;
  logoImage?: ImageObject;
  gameId: string;
  linkTo?: string;
  hoverEffect?: GameSliderHoverEffect;
}

const hoverEffectClass: Record<GameSliderHoverEffect, string> = {
  none: "",
  slideUp: "slide-up",
};

export const GameSliderItem = (props: GameSliderItemProps) => {
  const game = useAppSelector((app) => getCasinoGameById(app, Number(props.gameId)));
  const launchUrl = props.linkTo || toLaunchUrl(props.gameId, game?.name ?? props.name, game?.display);
  const logoImageURL = props.logoImage?.fields.file.url;
  const backgroundImageURL = props.backgroundImage?.fields.file.url;

  // Calculate aspect ratio from image metadata to prevent layout shifts
  const bgWidth = props.backgroundImage?.fields?.file?.details?.image?.width;
  const bgHeight = props.backgroundImage?.fields?.file?.details?.image?.height;
  // Fallback to 16:9 if dimensions not available (common game thumbnail ratio)
  const aspectRatio = bgWidth && bgHeight ? `${bgWidth} / ${bgHeight}` : undefined;

  /* Without aspect ratio, we can't use ImageContainer */
  const ImageContainerComponent = aspectRatio ? ImageContainer : "div";

  const hoverClass = hoverEffectClass[props.hoverEffect ?? "none"];

  return (
    <Link
      to={launchUrl}
      className={clsx("card-wrapper", hoverClass)}
    >
      <ImageContainerComponent
        aspectRatio={aspectRatio}
        className="card-game-list"
      >
        {backgroundImageURL && (
          <FadeInImage
            src={backgroundImageURL}
            className="bg"
            alt={props.name || ""}
          />
        )}
        {logoImageURL && (
          <div className="card-inner">
            <FadeInImage
              src={logoImageURL}
              className="logo"
              alt={props.name || ""}
            />
          </div>
        )}
      </ImageContainerComponent>

      <div className="card-game-name">
        <p className="name">{props.name}</p>
      </div>
    </Link>
  );
};
