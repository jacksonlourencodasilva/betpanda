import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { t } from "../../i18n";
import { AppState } from "../../RootReducer";
import "./CasinoSearchResults.scss";
import { CasinoGameInfo as CasinoGame, CasinoStudio } from "../../http/protocol";
import { getFilteredGames, getStudios } from "../../selectors/casino-selectors";
import { toSEOFriendlyString } from "../../user/ui/utils";
import { RouteComponentProps, withRouter } from "react-router-dom";
import { useCasinoFilterParams } from "./CasinoFilterParams";
import { SearchEvent } from "./CasinoSearch";
import { doLobbySearch } from "./LobbySearch";
import { ResolvedGameStyle, showsFallbackThumbnail } from "../enforcedGameStyle";
import { thumbnailOrientation } from "../../core/ui/atoms/GameThumbnailFallback/thumbnailOrientation";
import { fallbackOverrideUrl } from "../../core/ui/atoms/GameThumbnailFallback/fallbackOverride";
import { GameThumbnailFallback } from "../../core/ui/atoms/GameThumbnailFallback/GameThumbnailFallback";

// Height over width of the enforced style, handed to the stylesheet so it can widen or narrow the
// result image box around the row height it already owns.
const IMAGE_ASPECT_PROPERTY = "--casino-search-result-image-aspect";

/**
 * Inline style for one result image box: the picture, plus the enforced style's ratio when there is
 * one. Only the ratio crosses over — the box height stays in the stylesheet, so there is no pixel
 * value here to fall out of step with it.
 *
 * `url(undefined)` is a relative url the browser resolves and fetches, so a game with no picture has
 * to omit `background-image` entirely rather than interpolate one — a 404 per row per keystroke for
 * a box that paints nothing either way.
 */
const resultImageStyle = (imageUrl: string | undefined, enforced: ResolvedGameStyle | null | undefined): React.CSSProperties => {
  const background: React.CSSProperties = imageUrl ? { backgroundImage: `url(${imageUrl})` } : {};
  if (!enforced) {
    return background;
  }
  return { ...background, [IMAGE_ASPECT_PROPERTY]: enforced.height / enforced.width } as React.CSSProperties;
};

interface Props extends RouteComponentProps {
  searchString?: string;
  updateSearch?: (value: string) => void;
  results?: CasinoGame[];
  isMobile?: boolean;
  loggedIn?: boolean;
  studios?: CasinoStudio[];
  enforcedGameStyle?: ResolvedGameStyle | null;
}

interface State {
  selectedRow: number;
}
class CasinoSearchResults extends React.Component<Props, State> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listener: any;
  constructor(props: Props) {
    super(props);
    this.state = { selectedRow: 0 };
  }
  componentWillUnmount() {
    window.removeEventListener("message", this.listener);
  }

  componentDidMount(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.listener = (e: any) => {
      if (e.data.type == "search") {
        if (!this.props.results) {
          return;
        }
        const search: SearchEvent = e.data.value;
        if (search == SearchEvent.DOWN) {
          let selectedRow = this.state.selectedRow;
          if (this.state.selectedRow + 1 < this.props.results.length) {
            selectedRow++;
          }
          this.setState({ selectedRow: selectedRow });
        } else if (search == SearchEvent.UP) {
          let selectedRow = this.state.selectedRow;
          if (this.state.selectedRow > 0) {
            selectedRow--;
          }
          this.setState({ selectedRow: selectedRow });
        } else if (search == SearchEvent.SELECT) {
          if (this.props.results.length > this.state.selectedRow) {
            this.launchGame(this.props.results[this.state.selectedRow]);
          }
        }
      }
    };
    window.addEventListener("message", this.listener.bind(this));
  }
  componentDidUpdate(prevProps: Readonly<Props>): void {
    if (prevProps.searchString != this.props.searchString) {
      this.setState({ selectedRow: 0 });
    }
  }

  launchGame(g: CasinoGame) {
    this.props.updateSearch && this.props.updateSearch("");
    this.props.history.push(`/casino/play/${g.id}/${toSEOFriendlyString(g.name)}/auto`);
  }
  render() {
    const props = this.props;
    if (!props.searchString || props.searchString.length == 0) {
      return <div />;
    }
    const fallbackOrientation = thumbnailOrientation(props.enforcedGameStyle?.width, props.enforcedGameStyle?.height);
    let styles = {};
    if (props.isMobile) {
      const height = document.documentElement.clientHeight - 70;
      styles = {
        height: height + "px",
      };
    }
    return (
      <div
        className={"search-results-container"}
        style={styles}
      >
        <div className={"search-results-inner-container"}>
          {props.searchString && props.searchString.length > 0 && (!this.props.results || this.props.results.length == 0) && (
            <div className={"no-results"}>
              {t("casino.game-not-found")} : &apos;{props.searchString}&apos;
            </div>
          )}

          {this.props.results?.map?.((g: CasinoGame, i: number) => (
            <div
              className={"game-result-row " + (i == this.state.selectedRow ? "selected" : "")}
              key={"game" + g.id}
              onClick={() => this.launchGame(g)}
            >
              <div
                className={"game-image" + (props.enforcedGameStyle ? " enforced-style" : "")}
                style={resultImageStyle(g.imageUrl, props.enforcedGameStyle)}
                data-testid="casino-search-result-game-image"
              >
                {/* Same gate as the lobby tile, so a game with no artwork in the enforced style
                    reads as the same deliberate stand-in here as it does there rather than as a
                    hole in the list. The box is a containing block only under enforcement, which
                    is exactly when this can render. */}
                {showsFallbackThumbnail(g.imageUrl, props.enforcedGameStyle) && (
                  <GameThumbnailFallback
                    // No name or studio passed: the row prints both to the right of the box, and
                    // the box is one row tall, so labels inside it would be redundant and unreadable.
                    orientation={fallbackOrientation}
                    overrideImageUrl={fallbackOverrideUrl(fallbackOrientation, props.enforcedGameStyle?.fallbackImages)}
                  />
                )}
              </div>
              <div className={"game-title"}>
                <span className={"game-name"}>{g.name}</span>
                <span className={"game-studio"}>
                  {g.gameType} - {g.studioId && this.props.studios?.find((s) => s.id == g.studioId)?.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
}

const CasinoSearchResultsWrapper: React.FC<Props> = (props) => {
  const { selectedProviders: selectedStudioIds, selectedFeatures: selectedTagIds } = useCasinoFilterParams();
  const results = useSelector((state: AppState) => getFilteredGames(state, selectedStudioIds, selectedTagIds))?.games?.[0] ?? [];
  const searchString = useSelector((state: AppState) => state.casino.searchValue);
  const studios = useSelector((state: AppState) => getStudios(state));
  const isMobile = useSelector((state: AppState) => !!state.settings.mobile);
  // Resolved once per lobby payload and stored beside it, so the dropdown, the mobile full-screen
  // search and the lobby tiles all size against the same sample of a flag that can flip mid-session.
  const enforcedGameStyle = useSelector((state: AppState) => state.casino.enforcedGameStyle);
  const dispatch = useDispatch();
  const updateSearch = (value: string) => doLobbySearch(dispatch)(value);

  return (
    <CasinoSearchResults
      {...props}
      searchString={searchString}
      results={results}
      studios={studios}
      isMobile={isMobile}
      updateSearch={updateSearch}
      enforcedGameStyle={enforcedGameStyle}
    />
  );
};

const WrappedComponent = withRouter(CasinoSearchResultsWrapper);

export default WrappedComponent;
