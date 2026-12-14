import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import { CSSTransition } from "react-transition-group";
import { t } from "../../i18n";
import { selectMobilePreviewGame } from "../../navigation/NavigationActions";
import { AppState } from "../../RootReducer";
import { getSelectedPageId, getStudios } from "../../selectors/casino-selectors";
import { getLoggedIn } from "../../selectors/user-selectors";
import Translator from "../../Translator";
import { toggleFavouriteGame } from "../CasinoActions";
import { launchMobile, mapTranslations, getTranslatedImageUrl } from "./CasinoGameThumbnail";
import { FadeInImage } from "../../core/ui/molecules/FadeInImage/FadeInImage";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import "./MobileGamePreview.scss";

export const MobileGamePreview: React.FC = () => {
  const dispatch = useDispatch();
  const game = useSelector((app: AppState) => app.navigation.mobilePreviewGame);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentPageId = useSelector((app: AppState) => getSelectedPageId(app));
  const studios = useSelector((app: AppState) => getStudios(app));
  const isFavourite = useSelector((state: AppState) => {
    if (game?.id == null) return false;

    const pageId = getSelectedPageId(state);
    const favByPage = state.casino.favouriteGamesByPage?.find((f) => f.pageId === pageId);
    return favByPage?.ids?.includes(game?.id) ?? false;
  });
  const hasPlayForFun = game?.playForFun;
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const history = useHistory();
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  const handleToggleFavourite = useCallback(() => {
    if (!game) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(toggleFavouriteGame(game, currentPageId) as any);
  }, [dispatch, game, currentPageId]);

  const handleClose = useCallback(() => {
    dispatch(selectMobilePreviewGame(undefined));
  }, [dispatch]);

  const handlePlay = useCallback(() => {
    launchMobile(game, !loggedIn, history);
  }, [game, loggedIn, history]);

  const handlePlayForFun = useCallback(() => {
    launchMobile(game, true, history);
  }, [game, history]);

  const handleClickOutside = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        handleClose();
      }
    },
    [handleClose],
  );

  useEffect(() => {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    document.body.style.marginRight = scrollbarWidth + "px";
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      dispatch(selectMobilePreviewGame(undefined));
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);

      if (isMobile) {
        document.body.style.overflow = "";
        document.body.style.marginRight = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const imageUrl = game?.backgroundImageUrl || getTranslatedImageUrl(game?.imageUrl, mapTranslations(game));

  if (!game) {
    return <></>;
  }

  const studio = studios.find((s) => s.id == game.studioId);

  return (
    <CSSTransition
      in={true}
      timeout={0}
      classNames={"show-mobile-preview"}
      appear
      exit
    >
      <div
        className={"mobile-game-preview"}
        ref={containerRef}
      >
        {imageUrl && (
          <FadeInImage
            src={imageUrl}
            alt={game.name || "Game preview"}
            className="background-image"
            objectFit="cover"
          />
        )}
        <div className={"preview-content"}>
          <div className={"title-row"}>
            <div
              className={"favourite"}
              onClick={handleToggleFavourite}
            >
              <a
                className={"favourite" + (isFavourite ? " selected" : "")}
                role="button"
                aria-label={t("casino.favourite-toggle", undefined, "Favourite")}
                aria-pressed={isFavourite}
                data-testid="mobile-game-preview-favourite-toggle"
              >
                <Icon name={isFavourite ? "materialFavorite" : "materialFavoriteBorder"} />
              </a>
            </div>
            <div className={"title"}>
              <h4>
                {game.translations && (
                  <Translator
                    defaultTranslation={game.name}
                    translations={game.translations.map((t) => ({ lng: t.language, value: t.name }))}
                  />
                )}
                {!game.translations && game.name}
              </h4>
              <h5>{game && studio?.name}</h5>
            </div>
            <div
              className={"preview-close"}
              onClick={handleClose}
            >
              <Icon name="materialClose" />
            </div>
          </div>
          <div className={"game-play-button"}>
            <span
              className={"click-to-play"}
              onClick={handlePlay}
              data-testid="mobile-game-preview-play"
            >
              <Icon name="materialPlayCircleFilled" />
            </span>
          </div>
          {loggedIn && hasPlayForFun && (
            <div className={"play-for-fun"}>
              <button
                type="button"
                className="btn btn-secondary small"
                onClick={handlePlayForFun}
              >
                {t("preview.play-for-fun")}
              </button>
            </div>
          )}
        </div>
      </div>
    </CSSTransition>
  );
};
