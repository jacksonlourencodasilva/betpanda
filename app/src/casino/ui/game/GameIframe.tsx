import * as React from "react";
import { CasinoGameInfo as CasinoGame, CasinoGameAspectRatio, GameDisplay } from "../../../http/protocol";
import { DefaultPageLoader } from "../../../DefaultPageLoader";

export enum GameViewType {
  SCALE_OUT = "SCALE_OUT",
  FIXED = "FIXED",
}
interface Props {
  launchUrl: string;
  game: CasinoGame;
  fullscreen?: boolean;
}
function getAspectRatio(game?: CasinoGame) {
  if (!game || !game.aspectRatio) {
    return 16 / 9;
  }
  switch (game.aspectRatio) {
    case CasinoGameAspectRatio.R_3_4:
      return 3 / 4;
    case CasinoGameAspectRatio.R_4_3:
      return 4 / 3;
    case CasinoGameAspectRatio.R_9_16:
      return 9 / 16;
    case CasinoGameAspectRatio.R_16_9:
      return 16 / 9;
    default:
      return 16 / 9;
  }
}
const GAME_BORDER_WIDTH = 10;
export class CasinoGameComponent extends React.Component<Props, { height: number; width: number; marginTop: number; loading?: boolean }> {
  private iframeRef = React.createRef<HTMLIFrameElement>();

  constructor(props: Props) {
    super(props);
    this.state = { height: 200, width: -1, marginTop: 0, loading: true };
  }

  componentDidMount() {
    this.updateHeight();
    window.addEventListener("orientationchange ", () => {
      this.updateHeight();
    });
    window.addEventListener("resize", () => {
      this.updateHeight();
    });
  }
  componentDidUpdate(prevProps: Readonly<Props>) {
    if (this.props.fullscreen !== prevProps.fullscreen) {
      this.updateHeight();
    }
  }

  componentWillUnmount() {
    const container = document.getElementById("gameViewContainer");
    if (container) {
      container.style.width = "";
    }
  }

  updateHeight() {
    const container = document.getElementById("gameViewContainer");
    const mainNav = document.getElementById("mainNav");
    let mainNavHeight = 0;
    if (mainNav) {
      mainNavHeight = mainNav.getBoundingClientRect().height;
    }
    let sideMenu = document.querySelector(".menu-layout.fixed .menu-layout-sidebar");
    let sideMenuWidth = 0;

    if (sideMenu) {
      sideMenuWidth = sideMenu.getBoundingClientRect().width;
    } else {
      sideMenu = document.querySelector(".menu-layout.absolute .menu-layout-sidebar");
      if (sideMenu) {
        sideMenuWidth = sideMenu.getBoundingClientRect().width;
      }
    }
    const gameHeadWrapper = document.getElementById("gameHeadWrapper");
    if (gameHeadWrapper && mainNav && container) {
      let maxGameHeight = window.innerHeight - mainNavHeight - 50 - GAME_BORDER_WIDTH / 2;
      let maxGameWidth = container.offsetWidth - GAME_BORDER_WIDTH;
      if (this.props.fullscreen) {
        maxGameWidth = window.innerWidth - sideMenuWidth;
        maxGameHeight = window.innerHeight - mainNavHeight - gameHeadWrapper.offsetHeight;
        container.classList.add("fullscreen");
        container.style.width = maxGameWidth + "px";
        container.style.height = maxGameHeight + "px";
        container.style.marginTop = "0";
        gameHeadWrapper.style.width = "100%";

        this.setState({ height: maxGameWidth, width: maxGameHeight, marginTop: 0 });
      } else {
        maxGameWidth = Math.min(container.offsetWidth, Math.min(1140, window.innerWidth - 30 - sideMenuWidth)) - GAME_BORDER_WIDTH;
        container.classList.remove("fullscreen");
        container.style.width = "";
        container.style.height = "";
        gameHeadWrapper.style.width = "";

        const aspectRatio = getAspectRatio(this.props.game);
        let height = 0,
          width = 0;
        if (aspectRatio > 1) {
          //landscape
          width = maxGameWidth;
          height = width / aspectRatio;
          if (height > maxGameHeight) {
            height = maxGameHeight;
            width = height * aspectRatio;
          }
        } else {
          //portrait
          height = maxGameHeight;
          width = height * aspectRatio;
        }
        let marginTop = (maxGameHeight - height) / 2 - gameHeadWrapper.offsetHeight;
        if (marginTop < 0) {
          marginTop = 0;
        }
        gameHeadWrapper.style.width = toPx(width + GAME_BORDER_WIDTH);
        container.style.marginTop = toPx(marginTop);

        this.setState({ height: height, width: width, marginTop: marginTop });
      }
    }
  }
  getWidth() {
    return toPx(this.state.width - GAME_BORDER_WIDTH);
  }
  getContainerStyle() {
    if (this.props.fullscreen) {
      return { width: "100%", height: "100%" };
    }
    return { height: toPx(this.state.height + GAME_BORDER_WIDTH), width: toPx(this.state.width + GAME_BORDER_WIDTH) };
  }

  getIframeStyle() {
    if (this.props.fullscreen) {
      return { height: "calc(100% - 36px)", width: "100%" };
    }
    return { height: toPx(this.state.height), width: this.getWidth() };
  }
  render() {
    return (
      <div
        className={"game-container"}
        style={this.getContainerStyle()}
      >
        <div className={"game-container-inner"}>
          <iframe
            id={this.props.game.name || ""}
            ref={this.iframeRef}
            style={this.getIframeStyle()}
            className={"game"}
            scrolling={this.props.game.display === GameDisplay.SCALE_OUT ? "yes" : "no"}
            frameBorder={0}
            src={`${this.props.launchUrl}`}
            onLoad={() => {
              this.setState({ loading: false });
            }}
          />
          {this.state.loading && (
            <div className={"iframe-loader"}>
              <DefaultPageLoader />
            </div>
          )}
        </div>
      </div>
    );
  }
}
const toPx = (val: number) => {
  if (val < 0) {
    return "auto";
  } else {
    return val + "px";
  }
};
