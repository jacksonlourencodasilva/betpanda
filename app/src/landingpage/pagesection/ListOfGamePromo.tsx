import React, { useState } from "react";
import { isMobile } from "react-device-detect";
import { Link } from "react-router-dom";
import { useCasinoFilterParams } from "../../casino/ui/CasinoFilterParams";
import { GamePromo, ImageObject } from "../../contenful/types";
import { t } from "../../i18n";
import { useAppSelector } from "../../RootReducer";
import { getCasinoGameById, getJackpotAmountByGame } from "../../selectors/casino-selectors";
import { toLaunchUrl } from "../../utils/UrlUtils";
import FadeInImage from "../../core/ui/molecules/FadeInImage/FadeInImage";

interface Props {
  list?: GamePromo[];
  listId?: string;
}

interface OtherProps {
  hoverPlayButton?: boolean;
}
type AllProps = OtherProps & Props;

const PromoItem = (props: {
  name?: string;
  gameProvider?: string;
  new?: boolean;
  backgroundImage?: ImageObject;
  logoImage?: ImageObject;
  gameId?: string;
  providerId?: string;
  hoverPlayButton?: boolean;
}) => {
  const [error, setError] = useState(false);
  const { filterProviders } = useCasinoFilterParams();
  let target = "#";
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  let click = () => {};

  const jackpot = useAppSelector((app) => getJackpotAmountByGame(app, Number(props.gameId) ?? -1));
  const game = useAppSelector((app) => getCasinoGameById(app, Number(props.gameId)));

  if (props.providerId) {
    const providerId = props.providerId;
    click = () => filterProviders([parseInt(providerId)]);
  } else {
    const gameId = props.gameId;
    const name = props.name;
    target = toLaunchUrl(gameId, game?.name ?? name, game?.display);
  }
  return (
    <Link
      to={target}
      className={`card-wrapper ${props.hoverPlayButton ? `play-button` : ""}`}
      onClick={click}
    >
      {props.new && (
        <div className="ribbon-wrapper">
          <span className="ribbon">{t("common.new")}</span>
        </div>
      )}
      <div className="card-game-list">
        {error && (
          <div className={"error-bg"}>
            <span>{props.name}</span>
          </div>
        )}
        {props.backgroundImage && !error && (
          <FadeInImage
            src={props.backgroundImage?.fields?.file?.url}
            onError={() => setError(true)}
            className="bg"
            alt={props.name ? props.name : ""}
            width={props.backgroundImage?.fields?.file?.details?.image?.width}
            height={props.backgroundImage?.fields?.file?.details?.image?.height}
          />
        )}
        <div className="card-inner">
          {props.logoImage && (
            <FadeInImage
              src={props.logoImage?.fields?.file?.url}
              className="logo"
              alt={props.name ? props.name : ""}
              width={props.logoImage?.fields?.file?.details?.image?.width}
              height={props.logoImage?.fields?.file?.details?.image?.height}
            />
          )}
        </div>
        {props.hoverPlayButton && <div className="content-overlay"></div>}
      </div>
      {props.hoverPlayButton === undefined && (
        <div className={"card-game-name"}>
          {props.name && <p className="name">{props.name}</p>}
          {props.gameProvider && <p className="provider">{props.gameProvider}</p>}
        </div>
      )}
      {props.hoverPlayButton && (
        <div className={"game-play-button"}>
          <span className={"click-to-play"}>
            <i className={"material-icons"}>play_circle_filled</i>
          </span>
        </div>
      )}
      {jackpot && (
        <div className={"jackpot-container"}>
          <div className={"jackpot-amount"}>{jackpot}</div>
        </div>
      )}
    </Link>
  );
};

const ListOfGamePromo = (props: AllProps) => {
  const list = props.list;

  const mobile = isMobile ? "mobile slide" : "";
  const size = list?.length ?? 1;
  const columnSize = size > 5 ? 6 : list?.length;

  const playButton = props.hoverPlayButton && props.hoverPlayButton;
  return (
    <div className={`container-inner column-size-${columnSize} ${mobile}`}>
      {list &&
        list.length > 0 &&
        list.map((listPromo: GamePromo, idx: number) => {
          return (
            <PromoItem
              gameId={listPromo.gameId}
              backgroundImage={listPromo.backgroundImage}
              logoImage={listPromo.logoImage}
              name={listPromo.name}
              new={listPromo.new}
              key={idx}
              gameProvider={listPromo.gameProvider}
              providerId={listPromo.gameProviderId}
              hoverPlayButton={playButton}
            />
          );
        })}
    </div>
  );
};

export default ListOfGamePromo;
