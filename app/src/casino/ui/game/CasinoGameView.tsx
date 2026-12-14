import React from "react";
import "./CasinoGameView.scss";
import { connect } from "react-redux";
import { Redirect, RouteComponentProps, withRouter } from "react-router-dom";
import { Dispatch } from "redux";
import {
  CasinoGameInfo,
  CasinoGameInfo as CasinoGame,
  CasinoPage,
  CasinoPageTab,
  CasinoStudio,
  CurrencyDefinition,
  Exchange,
  GameDisplay,
  LaunchCasinoGameResponse,
  Settings,
} from "../../../http/protocol";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { PATH } from "../../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../../onboardingpage/modalview/utils";
import { AppState } from "../../../RootReducer";
import { getFavouritesBySelectedPage, getSelectedPage, getSelectedPageTab, getStudios, hasLobbyGames } from "../../../selectors/casino-selectors";
import { getCurrencyDefinitionByCode } from "../../../selectors/settings-selectors";
import Translator from "../../../Translator";
import { FreshChatButton } from "../../../ui/FreshChatButton";
import { goToLobby, isBot, toSEOFriendlyString } from "../../../user/ui/utils";
import { setShowBalance } from "../../../user/UserActions";
import CurrencyFormatter from "../../../utils/CurrencyFormatter";
import { Device } from "../../../utils/Device";
import CasinoGameMetaHelmet from "./CasinoGameMetaHelmet";
import { addPlayedGame, loadCasinoGames, toggleFavouriteGame } from "../../CasinoActions";
import { CasinoStatus } from "../../CasinoReducer";
import { isAcceptedGameSlug } from "../../routing/casinoSlugs";
import CasinoGameThumbnail, { launchMobile } from "../CasinoGameThumbnail";
import CasinoSearchResults from "../CasinoSearchResults";
import InGameCasinoSearch from "../InGameCasinoSearch";
import CurrencyConvertInfoModal from "./CurrencyConvertInfoModal";
import DemoPlayInfoModal from "./DemoPlayInfoModal";
import { CasinoGameComponent } from "./GameIframe";
import GameCloseButton from "../../../core/ui/molecules/GameCloseButton/GameCloseButton";
import { InputSwitch } from "../../../core/ui/atoms/InputSwitch/InputSwitch";
import MobileGameView from "./MobileGameView";
import { DefaultPageLoader } from "../../../DefaultPageLoader";
import GameCountryBlockedModal from "./modals/GameCountryBlockedModal";
import GameUserLimitBlockedModal from "./modals/GameUserLimitBlockedModal";
import GameKycBlockedModal from "./modals/GameKycBlockedModal";
import GameUserLimitInfoModal from "./modals/GameUserLimitInfoModal";
import ContributionInfoModal from "./modals/ContributionInfoModal";
import GameCurrencyNotSupportedModal from "./modals/GameCurrencyNotSupportedModal";
import GameBonusBlockedModal from "./modals/GameBonusBlockedModal";
import GameProviderUnavailableModal from "./modals/GameProviderUnavailableModal";
import { Icon } from "../../../core/ui/atoms/Icon/Icon";
import { WidgetSlot } from "../../../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../../../core/ui/organisms/Widget/widgetSlotIds";
const FullscreenButton = () => (
  <svg
    version="1.1"
    data-icon="expand"
    xmlns="http://www.w3.org/2000/svg"
    x="0px"
    y="0px"
    width="20px"
    height="20px"
    viewBox="0.25 18.5 648 648"
    enableBackground="new 0.25 18.5 648 648"
  >
    <polygon
      fill="#FFFFFF"
      points="244.46,18.5 82.75,18.5 0.25,18.5 0,18.5 0,262.7 82.75,262.7 82.75,101.25 244.46,101.25 "
    />
    <polygon
      fill="#FFFFFF"
      points="0.13,422.04 0.13,583.75 0.13,666.25 0.13,666.5 244.33,666.5 244.33,583.75 82.88,583.75 82.88,422.04 "
    />
    <polygon
      fill="#FFFFFF"
      points="403.79,666.5 565.5,666.5 648,666.49 648.25,666.49 648.25,422.29 565.5,422.29 565.5,583.75 403.79,583.75 "
    />
    <polygon
      fill="#FFFFFF"
      points="648.13,262.95 648.13,101.24 648.13,18.74 648.13,18.49 403.92,18.49 403.92,101.24 565.38,101.24 565.38,262.95 "
    />
  </svg>
);
type AllProps = Props & RouteComponentProps<{ mode?: string; gameId: string; name: string }>;

export enum LaunchMode {
  real = "real",
  fun = "fun",
  auto = "auto",
}
export enum GameMode {
  PLAY_FOR_REAL,
  PLAY_FOR_FUN,
  LOGIN_TO_PLAY_FOR_REAL,
}
interface Props {
  status?: CasinoStatus;
  game?: CasinoGame;
  loadCasinoGames?: () => void;
  setShowBalance?: (show: boolean) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  match?: any;
  gameId?: string;
  currencyCode?: string;
  windowSize: number;
  addPlayedGame: (id: CasinoGameInfo, pageId?: number) => void;
  searchValue?: string;
  favourite?: boolean;
  toggleFavourite?: (game?: CasinoGameInfo, pageId?: number) => void;
  settings?: Settings;
  loggedIn?: boolean;
  isMobile?: boolean;
  studios?: CasinoStudio[];
  selectedTab?: CasinoPageTab;
  selectedPage?: CasinoPage;
  currencyDefinition?: CurrencyDefinition;
  userModal: { verification: boolean; newUser: boolean };
  showBalance?: boolean;
  lobbyHasGames?: boolean;
}
/**
 * The own-props `connect` passes into `mapStateToProps` — the route match params (gameId, name, mode),
 * as opposed to the state-derived props `connect` injects.
 */
export type CasinoGameViewOwnProps = RouteComponentProps<{ gameId: string; name: string; mode?: string }>;

interface State {
  width: number;
  height: number;
  gameWidth: number;
  gameHeight: number;
  gameUrl?: string;
  fullscreen?: boolean;
  status?: LaunchUrlStatus;
  countryBlocked?: boolean;
  providerUnavailableForUser?: boolean;
  bonusBlocked?: boolean;
  userLimitBlocked?: boolean;
  userLimitAmount?: number;
  kycBlocked?: boolean;
  currencyNotSupported?: boolean;
  exchange?: Exchange;
  gameDisplay?: string;
  playForFun?: boolean;
  originals?: boolean;
  showContributionInfo?: boolean;
  contributionFactor?: number;
  maxWagerDisplay?: string;
}
enum LaunchUrlStatus {
  NONE,
  IN_PROGRESS,
  SUCCESS,
  ERROR,
}
export class CasinoGameView extends React.Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const playForFun = this.props.location.state && (this.props.location.state as any).playForFun ? (this.props.location.state as any).playForFun : false;

    this.state = {
      width: 0,
      height: 0,
      gameWidth: 0,
      gameHeight: 0,
      fullscreen: this.props.isMobile,
      status: LaunchUrlStatus.NONE,
      countryBlocked: false,
      providerUnavailableForUser: false,
      kycBlocked: false,
      userLimitBlocked: false,
      currencyNotSupported: false,
      gameDisplay: "",
      playForFun: playForFun,
      originals: false,
      showContributionInfo: false,
    };
  }

  getRequestedMode() {
    return this.getGameModeFromProps(this.props);
  }
  getRequestedModeFromProps(props: AllProps): string {
    const mode: LaunchMode = LaunchMode[props.match.params.mode as keyof typeof LaunchMode];
    return mode ? mode : LaunchMode.real;
  }
  getGameMode() {
    return this.getGameModeFromProps(this.props);
  }
  getPreviousGameMode(prevProps: Readonly<AllProps>) {
    return this.getGameModeFromProps(prevProps);
  }
  getGameModeFromProps(props: AllProps) {
    const mode = this.getRequestedModeFromProps(props);
    if (mode == LaunchMode.real) {
      if (props.loggedIn) {
        return GameMode.PLAY_FOR_REAL;
      } else {
        return GameMode.LOGIN_TO_PLAY_FOR_REAL;
      }
    } else if (mode == LaunchMode.fun) {
      if (props.game && props.game.playForFun) {
        return GameMode.PLAY_FOR_FUN;
      } else {
        return GameMode.LOGIN_TO_PLAY_FOR_REAL;
      }
    } else if (mode == LaunchMode.auto) {
      if (props.loggedIn) {
        return GameMode.PLAY_FOR_REAL;
      } else if (isBot(navigator.userAgent)) {
        return GameMode.LOGIN_TO_PLAY_FOR_REAL;
      } else if (props.game && props.game.playForFun) {
        return GameMode.PLAY_FOR_FUN;
      } else {
        return GameMode.LOGIN_TO_PLAY_FOR_REAL;
      }
    }
  }

  componentDidMount(): void {
    const menuContent = document.body.querySelector(".menu-layout-content");
    if (menuContent) {
      menuContent.classList.add("game-inview");
    }

    document.body.classList.add("playing-casino-game");
    document.querySelector("html")?.classList.add("playing-casino-game");
    if (this.props.status != CasinoStatus.DONE) {
      this.props.loadCasinoGames && this.props.loadCasinoGames();
    }

    window.addEventListener("message", (e) => {
      if (e.data.action == "exitCasinoGame") {
        this.props.history.push("/casino");
      }
    });

    if (this.props.game && this.props.game.display === GameDisplay.EMBEDDED) {
      // EMBEDDED games are hosted by BlinkCasinoGameView at /originals. Redirecting there instead
      // of launching here avoids opening a session that the redirect would immediately abandon —
      // Blink then opens a second one, which races the first into 409 DATA_LOCKED.
      this.toggleGameMode();
    } else if (this.props.game && (this.props.currencyCode || this.getGameMode() == GameMode.PLAY_FOR_FUN)) {
      this.initGame(this.props.game, this.props.currencyCode);
    }
  }

  initGame(game: CasinoGame, currencyCode?: string) {
    // The single choke point for both launch call sites: render() answers a not-found address with
    // the 404 page, but React still commits the update that classified it, so without this a
    // crawler walking bad slugs would open one real launch session per request and write a
    // recently-played entry for an address we are declaring does not exist.
    if (this.isNotFound()) {
      return;
    }
    if (game.id) {
      this.props.addPlayedGame(game, this.props.selectedPage?.id);
    }
    this.fetchLaunchUrl(currencyCode);
  }

  fetchLaunchUrl(currencyCode?: string) {
    if (this.getGameMode() == GameMode.PLAY_FOR_FUN) {
      this.setState({ gameUrl: undefined, status: LaunchUrlStatus.IN_PROGRESS });
      getContainer()
        .getCasinoService()
        .getDemoGameLaunchUrl("" + this.props.gameId, getContainer().getSettingsService().getActiveLocale().code, this.props.isMobile)
        .then((launch: LaunchCasinoGameResponse) => {
          this.setState({
            gameUrl: launch.url,
            status: LaunchUrlStatus.SUCCESS,
            countryBlocked: launch.status === "COUNTRY_BLOCKED",
            providerUnavailableForUser: launch.status === "PROVIDER_UNAVAILABLE",
            exchange: launch.exchange,
            gameDisplay: (this.props.game && this.props.game.display) || "",
          });
        })
        .catch(() => {
          this.setState({ status: LaunchUrlStatus.ERROR });
        });
    } else if (this.getGameMode() == GameMode.PLAY_FOR_REAL && currencyCode) {
      this.setState({ gameUrl: undefined, status: LaunchUrlStatus.IN_PROGRESS });
      getContainer()
        .getCasinoService()
        .getGameLaunchUrl("" + this.props.gameId, currencyCode, this.props.isMobile, getContainer().getSettingsService().getActiveLocale().code)
        .then((launch: LaunchCasinoGameResponse) => {
          const bc = launch.bonusContext;
          const contributionFactor = bc?.contributionFactor;
          const maxWager = bc?.maxWager;
          const rawUserLimit = (launch as unknown as { userLimit?: number }).userLimit;
          const computedUserLimitAmount = rawUserLimit && rawUserLimit > 0 ? rawUserLimit : undefined;

          // Determine whether to show contribution info
          const hasLimitedContribution = contributionFactor !== undefined && contributionFactor < 1;
          const hasWagerCap = maxWager !== undefined;
          const showContributionInfo = !!bc && !bc.blockedFromPlaying && (hasLimitedContribution || hasWagerCap);

          const formatCurrency = (amount: number) =>
            this.props.currencyDefinition ? CurrencyFormatter.formatWithSymbol(this.props.currencyDefinition, amount) : undefined;

          const calculateLimitDisplay = () => {
            // Edge case: 0% contribution → prefer user limit if exists
            if (contributionFactor === 0 && computedUserLimitAmount !== undefined) {
              return { maxWagerDisplay: undefined as string | undefined, userLimitAmountToShow: computedUserLimitAmount as number | undefined };
            }
            if (maxWager === undefined) {
              return { maxWagerDisplay: undefined as string | undefined, userLimitAmountToShow: computedUserLimitAmount };
            }
            if (computedUserLimitAmount === undefined) {
              return { maxWagerDisplay: formatCurrency(maxWager), userLimitAmountToShow: undefined as number | undefined };
            }
            return maxWager <= computedUserLimitAmount
              ? { maxWagerDisplay: formatCurrency(maxWager), userLimitAmountToShow: undefined as number | undefined }
              : { maxWagerDisplay: undefined as string | undefined, userLimitAmountToShow: computedUserLimitAmount };
          };

          const { maxWagerDisplay, userLimitAmountToShow } = calculateLimitDisplay();

          this.setState({
            gameUrl: launch.url,
            status: LaunchUrlStatus.SUCCESS,
            countryBlocked: launch.status === "COUNTRY_BLOCKED",
            providerUnavailableForUser: launch.status === "PROVIDER_UNAVAILABLE",
            currencyNotSupported: launch.status === "CURRENCY_NOT_SUPPORTED",
            bonusBlocked: launch.bonusContext?.blockedFromPlaying,
            userLimitBlocked: (launch as unknown as { userLimit?: number }).userLimit === 0,
            userLimitAmount: userLimitAmountToShow,
            kycBlocked: launch.status === "KYC_REQUIRED",
            exchange: launch.exchange,
            gameDisplay: (this.props.game && this.props.game.display) || "",
            originals: launch && launch?.originals,
            showContributionInfo: showContributionInfo,
            contributionFactor: contributionFactor,
            maxWagerDisplay: maxWagerDisplay,
            // pass formatted user limit to modal via prop
            // keep numeric in state for any future logic
          });

          // Removed toast message about bonus contribution and wager cap
        })
        .catch(() => {
          this.setState({ status: LaunchUrlStatus.ERROR });
        });
    }
  }

  hasGameModeChanged(prevProps: Readonly<AllProps>) {
    return this.getGameMode() != this.getGameModeFromProps(prevProps);
  }
  hasGameChanged(game: CasinoGame, prevGame?: CasinoGame) {
    if (!prevGame) {
      return true;
    }
    return game.id != prevGame.id;
  }
  componentDidUpdate(prevProps: Readonly<AllProps>): void {
    if (!this.state.gameUrl) {
      if (this.props.gameId && this.props.currencyCode && this.props.showBalance == true) {
        this.props.setShowBalance && this.props.setShowBalance(false);
      }
    }
    let initGameRequired = false;
    const game = this.props.game;
    if (!game || !this.props.currencyCode) {
      initGameRequired = false; // game has not loaded yet
    }
    if (this.props.currencyCode != prevProps.currencyCode) {
      initGameRequired = true;
    } else if (this.hasGameModeChanged(prevProps)) {
      initGameRequired = true;
    } else if (game && this.hasGameChanged(game, prevProps.game)) {
      initGameRequired = true;
    }

    if (prevProps.loggedIn == false && this.props.loggedIn) {
      if (this.props.location.pathname.includes(LaunchMode.fun)) {
        const path = this.props.location.pathname.replace(/\/fun/g, "");
        this.props.history.push(path);
      }
    }

    const isEmbedded = !!game && game.display === GameDisplay.EMBEDDED;
    // EMBEDDED games only launch in BlinkCasinoGameView after the redirect below; launching here
    // too would open a competing session (the double-launch that races into 409 DATA_LOCKED).
    if (initGameRequired && game && !isEmbedded && (this.props.currencyCode || this.getGameMode() == GameMode.PLAY_FOR_FUN)) {
      this.initGame(game, this.props.currencyCode);
    }
    if (isEmbedded) {
      this.toggleGameMode();
    }

    if (window.fcWidget) {
      window.fcWidget.hide();
    }
  }

  componentWillUnmount() {
    const menuContent = document.body.querySelector(".menu-layout-content");
    if (menuContent) {
      menuContent.classList.remove("game-inview");
    }
    document.body.classList.remove("playing-casino-game");
    document.querySelector("html")?.classList.remove("playing-casino-game");
    this.props.setShowBalance && this.props.setShowBalance(true);

    if (window.fcWidget) {
      window.fcWidget.show();
    }
  }

  handleFullscreen = () => {
    this.setState({ fullscreen: !this.state.fullscreen });
  };
  isFullscreen() {
    if (this.isScaleOut()) {
      return true;
    }
    return this.state.fullscreen;
  }
  isScaleOut() {
    return this.props.game && this.props.game.display == GameDisplay.SCALE_OUT;
  }
  close() {
    goToLobby(this.props.history, this.props.selectedPage, this.props.selectedTab);
  }

  goToProfilePage() {
    this.props.history.push("/account/profile");
  }

  hasBackground() {
    return this.props.game && this.props.game.backgroundImageUrl && this.props.game.backgroundImageUrl.trim().length > 0;
  }
  getMetaHelmet(): JSX.Element {
    return (
      <CasinoGameMetaHelmet
        game={this.props.game}
        settings={this.props.settings}
        studios={this.props.studios}
      />
    );
  }
  toggleGameMode = () => {
    const mode = this.getGameMode();
    if (mode === GameMode.PLAY_FOR_REAL) {
      launchMobile(this.props.game, true, this.props.history);
    } else {
      launchMobile(this.props.game, false, this.props.history);
    }
  };

  getMobileViewContainerClass() {
    const studio = this.props.studios?.find((s: CasinoStudio) => s.id == this.props.game?.studioId);
    return `mobile-game-studio-${toSEOFriendlyString(studio?.name)}`;
  }

  /**
   * Whether this address names no real game, and should therefore render the 404 page.
   *
   * Only decided once the lobby is DONE — until then a valid game is legitimately absent, and
   * redirecting would hand prerender.io a 404 for an address that exists.
   *
   * EMBEDDED games are excluded: componentDidMount is already sending them to /originals, where
   * the address is rebuilt from the game name, so a wrong slug is corrected rather than rejected.
   */
  isNotFound(): boolean {
    if (this.props.status !== CasinoStatus.DONE) {
      return false;
    }

    const game = this.props.game;
    if (!game) {
      // A lobby carrying no games at all says nothing about which ids are real — a filtered
      // or degraded response would otherwise 404 every indexed game URL. Same fail-open as
      // the lobby routes.
      return !!this.props.lobbyHasGames;
    }
    if (game.display === GameDisplay.EMBEDDED) {
      return false;
    }

    const names = [game.name, ...(game.translations ?? []).map((translation) => translation.name)];
    return !isAcceptedGameSlug(this.props.match.params.name, names);
  }

  render() {
    // Ahead of every other branch so an unknown game id reaches the 404 page instead of the
    // inline "failed to load" alert below, which answers a crawler with 200.
    if (this.isNotFound()) {
      return <Redirect to={"/404"} />;
    }

    const localCode = this.state.exchange && this.state.exchange.local && this.state.exchange.local.code;
    const localName = this.state.exchange && this.state.exchange.local && this.state.exchange.local.name;
    const providerCode = this.state.exchange && this.state.exchange.provider && this.state.exchange.provider.code;
    const providerName = this.state.exchange && this.state.exchange.provider && this.state.exchange.provider.name;

    const isLoading = this.props.status == CasinoStatus.NONE || this.props.status == CasinoStatus.LOADING || this.state.status == LaunchUrlStatus.IN_PROGRESS;

    // Desktop gets a centered loader while the launch URL is in flight. Mobile
    // falls through to MobileGameView below, which renders its own in-frame
    // spinner so the always-on close button stays reachable.
    if (isLoading && !this.props.isMobile) {
      return (
        <div className={"loader-container desktop"}>
          <DefaultPageLoader />
        </div>
      );
    }

    if (!isLoading && this.state.countryBlocked) {
      return <GameCountryBlockedModal onClose={() => this.close()} />;
    } else if (!isLoading && this.state.providerUnavailableForUser) {
      return <GameProviderUnavailableModal onClose={() => this.close()} />;
    } else if (!isLoading && this.state.bonusBlocked) {
      return <GameBonusBlockedModal onClose={() => this.close()} />;
    } else if (!isLoading && this.state.userLimitBlocked) {
      return <GameUserLimitBlockedModal onClose={() => this.close()} />;
    } else if (!isLoading && this.state.showContributionInfo) {
      return (
        <ContributionInfoModal
          contributionFactor={this.state.contributionFactor}
          maxWagerDisplay={this.state.maxWagerDisplay}
          userLimitAmount={this.state.userLimitAmount}
          onBackToLobby={() => this.close()}
          onContinue={() => this.setState({ showContributionInfo: false, userLimitAmount: undefined })}
        />
      );
    } else if (!isLoading && this.state.userLimitAmount && this.state.userLimitAmount > 0) {
      return (
        <GameUserLimitInfoModal
          amount={this.state.userLimitAmount}
          onBackToLobby={() => this.close()}
          onContinue={() => this.setState({ userLimitAmount: undefined })}
        />
      );
    } else if (!isLoading && this.state.kycBlocked) {
      return <GameKycBlockedModal onClose={() => this.close()} />;
    } else if (!isLoading && this.state.currencyNotSupported) {
      return (
        <>
          {this.getMetaHelmet()}
          <GameCurrencyNotSupportedModal onBackToLobby={() => this.close()} />
        </>
      );
    } else if (!isLoading && (this.state.status == LaunchUrlStatus.ERROR || (!this.props.game && this.props.status == CasinoStatus.DONE))) {
      return (
        <div className={"container"}>
          {this.getMetaHelmet()}
          <div className={"row"}>
            <div className={"col-md-6 error-loading-game"}>
              <div className={"alert alert-warning"}>{t("casino.failed-to-load-game")}</div>
              <a
                className={"btn btn-primary"}
                onClick={() => this.close()}
              >
                {t("casino.back-to-lobby")}
              </a>
            </div>
          </div>
        </div>
      );
    } else if (!isLoading && this.getGameMode() == GameMode.LOGIN_TO_PLAY_FOR_REAL) {
      return (
        <div
          className={"main-container"}
          id={"pageContainer"}
        >
          {this.getMetaHelmet()}
          <div className={"container login-to-play-container"}>
            {this.props.isMobile && (
              <GameCloseButton
                data-testid="casino-game-close-button-login"
                variant="overlay"
                onClose={() => this.close()}
              />
            )}
            <div className={"row casino-game-login-row"}>
              {this.props.game && (
                <CasinoGameThumbnail
                  // Remounted per game: the image molecule latches its own load error for the life
                  // of the instance, so a reused one renders nothing for the next game's picture.
                  key={this.props.game.id}
                  compact={false}
                  game={this.props.game}
                  // eslint-disable-next-line @typescript-eslint/no-empty-function
                  updateSearchValue={() => {}}
                  loggedIn={false}
                  // eslint-disable-next-line @typescript-eslint/no-empty-function
                  favourite={false}
                  // eslint-disable-next-line @typescript-eslint/no-empty-function
                  toggleFavourite={() => {}}
                />
              )}
            </div>
            <div className={"row games-list casino-game-login-row"}>
              <div className={"casino-game-login"}>
                <h1 className={`title`}>
                  {this.props.game?.name && (
                    <Translator
                      defaultTranslation={this.props.game.name}
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      translations={(this.props.game.translations ?? []).map((tr: any) => ({ lng: tr.language, value: tr.name }))}
                    />
                  )}
                </h1>
                {this.props.game?.description && (
                  <p className={"game-description"}>
                    <Translator
                      defaultTranslation={this.props.game?.description}
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      translations={(this.props.game?.translations ?? []).map((tr: any) => ({ lng: tr.language, value: tr.description }))}
                    />
                  </p>
                )}
                <p>{t("casino.login-or-register")}</p>
                <button
                  onClick={() => {
                    setModalPath({ path: { type: PATH.LOGIN, modal: PATH.MODAL_TYPE }, history: this.props.history, options: this.props.userModal });
                  }}
                  className={"btn btn-cta full-width"}
                >
                  {t("casino.category.logInToPlay")}
                </button>
                <a
                  onClick={() => this.close()}
                  className={"btn btn-primary back-to-lobby"}
                >
                  {t("casino.back-to-lobby")}
                </a>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (this.props.isMobile) {
      const isLandscape = Device.isLandscape();

      return (
        <div className={this.getMobileViewContainerClass()}>
          {this.getMetaHelmet()}
          {this.getGameMode() == GameMode.PLAY_FOR_FUN && !this.props.loggedIn && <DemoPlayInfoModal reminderInMinutes={10} />}
          {this.state.exchange && <CurrencyConvertInfoModal exchange={this.state.exchange} />}
          <MobileGameView
            gameUrl={this.state.gameUrl}
            gameName={this.props.game?.name}
            isLandscape={isLandscape}
            onClose={() => this.close()}
          />
        </div>
      );
    }
    if (!this.state.gameUrl) {
      return <div />;
    }
    if (!this.props.game) {
      return <div />;
    }

    return (
      <div
        className={"main-container casino-main-container"}
        id={"#pageContainer"}
      >
        {this.getMetaHelmet()}
        {this.getGameMode() == GameMode.PLAY_FOR_FUN && !this.props.loggedIn && <DemoPlayInfoModal reminderInMinutes={5} />}
        {this.state.exchange && <CurrencyConvertInfoModal exchange={this.state.exchange} />}
        {this.hasBackground() && (
          <div
            className={"casino-game-background"}
            style={{ backgroundImage: `url(${this.props.game.backgroundImageUrl})` }}
          />
        )}

        <div
          className={"game-view-container gradient " + (this.hasBackground() ? "with-background" : "")}
          id={"gameViewContainer"}
        >
          {this.props.searchValue && this.props.searchValue.length > 0 && (
            <div
              style={{ left: 0, top: "35px" }}
              className={"game-search-result"}
            >
              <CasinoSearchResults />
            </div>
          )}

          <div
            className={"game-head-wrapper"}
            id={"gameHeadWrapper"}
          >
            <div className={"game-head-section"}>
              <div className={"search-section"}>
                <WidgetSlot slotId={WIDGET_SLOT_IDS.CASINO_GAME_HEADER} />
                <InGameCasinoSearch />
                {localCode && providerCode && (
                  <div
                    className={"exchange-container"}
                    title={t("casino.currency-convert-modal.message", { localName: localName, providerName: providerName })}
                  >
                    {localCode} ⇄ {providerCode}
                  </div>
                )}
                <div className={"play-for-fun-switch"}>
                  <div className={"inner"}>
                    <span className={"fun"}>{t("casino.fun-play")}</span>
                    <InputSwitch
                      id="fun-game-switch"
                      data-testid="fun-game-switch"
                      aria-label={t("casino.play-mode-toggle-label", undefined, "Switch between fun and real play")}
                      checked={this.getGameMode() === GameMode.PLAY_FOR_REAL}
                      onChange={this.toggleGameMode}
                    />

                    <span className={"real"}>{t("casino.real-play")}</span>
                  </div>
                </div>
              </div>
              <div className={"icon-section"}>
                <div className={"favourite-container game-button"}>
                  <a
                    onClick={() => this.props.toggleFavourite && this.props.toggleFavourite(this.props.game, this.props.selectedPage?.id)}
                    className={"favourite" + (this.props.favourite ? " selected" : "")}
                    role="button"
                    aria-label={t("casino.favourite-toggle", undefined, "Favourite")}
                    aria-pressed={!!this.props.favourite}
                    data-testid="casino-game-view-favourite-toggle"
                  >
                    <Icon name="materialFavorite" />
                  </a>
                </div>

                {!this.isScaleOut() && (
                  <div
                    onClick={() => this.handleFullscreen()}
                    className={"game-fullscreen game-button"}
                  >
                    <FullscreenButton />
                  </div>
                )}
                <div
                  onClick={() => this.close()}
                  className={"game-close game-button"}
                >
                  <Icon name="close" />
                </div>
              </div>
            </div>
          </div>
          <CasinoGameComponent
            fullscreen={this.isFullscreen()}
            game={this.props.game}
            launchUrl={this.state.gameUrl}
          />
        </div>

        {!this.isFullscreen() && <FreshChatButton gameView={true} />}
      </div>
    );
  }
}

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loadCasinoGames: () => dispatch(loadCasinoGames() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setShowBalance: (show: boolean) => dispatch(setShowBalance(show) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addPlayedGame: (game: CasinoGameInfo, pageId?: number) => dispatch(addPlayedGame(game, pageId) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toggleFavourite: (game?: CasinoGameInfo, pageId?: number) => game && dispatch(toggleFavouriteGame(game, pageId) as any),
});
const mapStateToProps = (app: AppState, props: CasinoGameViewOwnProps) => {
  let currency = app.user.activeCurrency ?? "";
  const balances = app.user.balances;
  if (!currency && balances && balances.length > 0) {
    if (balances[0].balance && balances[0].balance.currencyCode) {
      currency = balances[0].balance.currencyCode;
    }
  }
  const gameId = props.match.params.gameId;
  const game = app.casino.lobby?.games?.[gameId];
  // The id is a raw path segment, so it is compared as one — the lobby is keyed by the same string.
  const isFavourite = !!getFavouritesBySelectedPage(app).find((g: CasinoGameInfo) => String(g.id) === gameId);

  return {
    status: app.casino.status,
    game: game,
    userModal: app.user.modal,
    gameId: gameId,
    currencyCode: currency,
    windowSize: app.settings.windowSize,
    searchValue: app.casino.searchValue,
    favourite: isFavourite,
    settings: app.settings.settings,
    loggedIn: app.user.user && app.user.user.loggedIn,
    studios: getStudios(app),
    selectedTab: getSelectedPageTab(app),
    selectedPage: getSelectedPage(app),
    currencyDefinition: getCurrencyDefinitionByCode(app, currency),
    showBalance: app.user.showBalance,
    isMobile: app.settings.mobile,
    lobbyHasGames: hasLobbyGames(app),
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, dispatchToProps)(withRouter<AllProps, any>(CasinoGameView) as any);
