import React from "react";
import "../CasinoGameView.scss";
import "./BlinkCasinoGameView.scss";
import { connect } from "react-redux";
import { RouteComponentProps, withRouter } from "react-router-dom";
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
} from "../../../../http/protocol";
import { t } from "../../../../i18n";
import { getContainer } from "../../../../ioc/IOCSetup";
import { showSideMenu } from "../../../../navigation/NavigationActions";
import { PATH } from "../../../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../../../onboardingpage/modalview/utils";
import { AppDispatch, AppState } from "../../../../RootReducer";
import { getFavouritesBySelectedPage, getSelectedPage, getSelectedPageTab, getStudios } from "../../../../selectors/casino-selectors";
import { getCurrencyDefinitionByCode } from "../../../../selectors/settings-selectors";
import { fetchSettings } from "../../../../settings/SettingsActions";
import Translator from "../../../../Translator";
import { goToLobby, isBot } from "../../../../user/ui/utils";
import { setShowBalance } from "../../../../user/UserActions";
import CurrencyFormatter from "../../../../utils/CurrencyFormatter";
import CasinoGameMetaHelmet from "../CasinoGameMetaHelmet";
import {
  addPlayedGame,
  fetchGamesByStudioId,
  fetchProvisionalOriginalGames,
  getOriginalsStudioName,
  getStudioByName,
  loadCasinoGames,
  setGamesByStudio,
  toggleFavouriteGame,
} from "../../../CasinoActions";
import { CasinoStatus } from "../../../CasinoReducer";
import CasinoGameThumbnail, { launchMobile } from "../../CasinoGameThumbnail";
import BlinkCasinoGameComponent from "./BlinkGameComponent";
import GameCountryBlockedModal from "../modals/GameCountryBlockedModal";
import GameUserLimitBlockedModal from "../modals/GameUserLimitBlockedModal";
import GameKycBlockedModal from "../modals/GameKycBlockedModal";
import GameUserLimitInfoModal from "../modals/GameUserLimitInfoModal";
import GameCurrencyNotSupportedModal from "../modals/GameCurrencyNotSupportedModal";
import ContributionInfoModal from "../modals/ContributionInfoModal";
import GameBonusBlockedModal from "../modals/GameBonusBlockedModal";
import GameProviderUnavailableModal from "../modals/GameProviderUnavailableModal";

type AllProps = Props & RouteComponentProps<{ mode?: string; gameId: string; name: string }>;

export const BLINK_LOGIN_REQUIRED_EVENT = "blink-login-required";

export enum LaunchMode {
  real = "real",
  fun = "fun",
  auto = "auto",
}
export enum GameMode {
  PLAY_FOR_REAL,
  PLAY_FOR_FUN,
  LOGIN_TO_PLAY_FOR_REAL,
  /**
   * No session exists, so the launcher boots with a null token: no launch
   * call, no balance, no wallet, no round. Every bet-affecting control asks us
   * to open the login/signup modal. Distinct from PLAY_FOR_FUN, which is a
   * real demo round against the provider and which Blink does not support
   * (`BlinkIntegrationService.createCasinoGameDemoModeLaunchUrl` throws).
   */
  PREVIEW = "preview",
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
  hideSideMenu?: () => void;
  fetchGamesByStudioId: (studioId: number) => Promise<CasinoGameInfo[]>;
  setGamesByStudio: (games: CasinoGameInfo[]) => void;
  appState: AppState;
  fetchSettings: () => void;
  fetchProvisionalOriginalGames?: (studioName: string) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  originalGames: any;
  originalGamesProvisional?: boolean;
}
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
  loading: boolean;
  exchange?: Exchange;
  gameDisplay?: string;
  playForFun?: boolean;
  originals?: boolean;
  loadingGames: boolean;
  getOriginalsStudio?: CasinoStudio;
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
export class BlinkCasinoGameView extends React.Component<AllProps, State> {
  // Recently played is kept per lobby page, so a game launched before the lobby has loaded is
  // recorded once it has.
  private unrecordedPlayedGame?: CasinoGame;

  constructor(props: AllProps) {
    super(props);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const playForFun = this.props.location.state && (this.props.location.state as any).playForFun ? (this.props.location.state as any).playForFun : false;

    this.state = {
      loading: true,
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
      userLimitAmount: undefined,
      currencyNotSupported: false,
      gameDisplay: "",
      playForFun: playForFun,
      originals: false,
      loadingGames: false,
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
      } else if (isBot(navigator.userAgent)) {
        // Keep crawlable title and description markup outside the launcher's shadow root.
        return GameMode.LOGIN_TO_PLAY_FOR_REAL;
      } else {
        return GameMode.PREVIEW;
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
        return GameMode.PREVIEW;
      }
    }
  }

  /** Token inside the current launch config, if it carries one. */
  getLaunchToken(): string | null {
    if (!this.state.gameUrl) return null;
    try {
      return JSON.parse(this.state.gameUrl)?.token ?? null;
    } catch {
      return null;
    }
  }

  /** Preview requires neither a session nor a wallet currency. */
  isPreviewMode(props: AllProps = this.props): boolean {
    return this.getGameModeFromProps(props) === GameMode.PREVIEW;
  }

  componentDidMount(): void {
    document.body.classList.add("playing-casino-game");
    document.querySelector("html")?.classList.add("playing-casino-game");
    if (this.props.status != CasinoStatus.DONE) {
      this.props.loadCasinoGames && this.props.loadCasinoGames();
    }
    if (this.props.originalGames.length === 0) {
      this.fetchData();
    }
    if (localStorage.getItem("menustate") === "on") {
      this.props.hideSideMenu && this.props.hideSideMenu();
    }

    window.addEventListener("message", (e) => {
      if (e.data.action == "exitCasinoGame") {
        this.props.history.push("/casino");
      }
    });

    window.addEventListener(BLINK_LOGIN_REQUIRED_EVENT, this.handleBlinkLoginRequired);

    if (this.props.game && (this.props.currencyCode || this.getGameMode() == GameMode.PLAY_FOR_FUN || this.isPreviewMode())) {
      this.initGame(this.props.game, this.props.currencyCode);
    }
  }
  toggleGameMode = () => {
    const mode = this.getGameMode();
    if (mode === GameMode.PLAY_FOR_REAL) {
      launchMobile(this.props.game, true, this.props.history);
    } else {
      launchMobile(this.props.game, false, this.props.history);
    }
  };

  initGame(game: CasinoGame, currencyCode?: string) {
    if (game.id) {
      this.unrecordedPlayedGame = game;
      this.recordPlayedGame();
    }

    this.fetchLaunchUrl(currencyCode);
  }

  recordPlayedGame() {
    const game = this.unrecordedPlayedGame;
    if (!game || !this.props.appState.casino.lobby?.pages) return;
    this.unrecordedPlayedGame = undefined;
    this.props.addPlayedGame(game, this.props.selectedPage?.id);
  }

  fetchLaunchUrl(currencyCode?: string) {
    if (this.getGameMode() == GameMode.PREVIEW) {
      // No session, so nothing to launch: /casino/launch needs auth and
      // /casino/launch-demo throws NotImplementedException for Blink. The
      // launcher only needs the Blink game id, which is the same `externalId`
      // the server forwards on a real launch
      // (BlinkIntegrationService.createCasinoGameLaunchUrl) and which the
      // public casino lobby already carries. Brand and script URL are left out
      // so BlinkGameComponent resolves them from the client manifest and
      // settings, exactly as it does when a launch response omits them.
      const game = this.props.game?.externalId;
      if (!game) {
        // A game with no externalId cannot be addressed in the launcher; fall
        // back to the login card rather than booting it blank.
        this.setState({ gameUrl: undefined, status: LaunchUrlStatus.NONE });
        return;
      }
      this.setState({
        gameUrl: JSON.stringify({ game, token: null }),
        status: LaunchUrlStatus.SUCCESS,
        gameDisplay: this.props.game?.display || "",
      });
      return;
    }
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

          const hasLimitedContribution = contributionFactor !== undefined && contributionFactor < 1;
          const hasWagerCap = maxWager !== undefined;
          const showContributionInfo = !!bc && !bc.blockedFromPlaying && (hasLimitedContribution || hasWagerCap);

          const formatCurrency = (amount: number) =>
            this.props.currencyDefinition ? CurrencyFormatter.formatWithSymbol(this.props.currencyDefinition, amount) : undefined;

          const calculateLimitDisplay = () => {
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
    const { settings, appState, originalGames, originalGamesProvisional } = this.props;
    const clientManifestChanged = prevProps.settings?.clientManifest !== settings?.clientManifest;
    const settingsJustLoaded = !prevProps.settings && settings;
    const studiosChanged = prevProps.appState.casino.lobby?.studios !== appState.casino.lobby?.studios;

    // A provisional list is swapped for the lobby-filtered one as soon as the lobby lands.
    if (
      (settingsJustLoaded || clientManifestChanged || studiosChanged) &&
      appState.settings?.settings?.clientManifest &&
      appState.casino.lobby?.studios &&
      (originalGames.length === 0 || originalGamesProvisional)
    ) {
      this.fetchData();
    }

    if (prevProps.appState.casino.lobby?.pages !== appState.casino.lobby?.pages) {
      this.recordPlayedGame();
    }

    if (!this.state.gameUrl) {
      if (this.props.gameId && this.props.currencyCode && this.props.showBalance == true) {
        this.props.setShowBalance && this.props.setShowBalance(false);
      }
    }
    // The originals list may need reloading when the authenticated audience changes.
    if (prevProps.loggedIn !== this.props.loggedIn && this.props.originalGames.length === 0) {
      this.fetchData();
    }

    let initGameRequired = false;
    const game = this.props.game;
    // Preview has no wallet currency to wait for.
    const needsCurrency = !this.isPreviewMode();
    if (!game || (needsCurrency && !this.props.currencyCode)) {
      initGameRequired = false; // game has not loaded yet
    } else if (this.props.loggedIn && !prevProps.loggedIn) {
      // User just logged in - initialize game
      initGameRequired = true;
      this.setState({ originals: false });
    } else if (this.props.loggedIn && this.props.currencyCode !== prevProps.currencyCode && !prevProps.currencyCode) {
      // The first wallet currency can arrive after the login update.
      initGameRequired = true;
    } else if (this.hasGameModeChanged(prevProps)) {
      initGameRequired = true;
    } else if (game && this.hasGameChanged(game, prevProps.game)) {
      initGameRequired = true;
    }

    if (initGameRequired && game && (this.props.currencyCode || this.isPreviewMode())) {
      this.initGame(game, this.props.currencyCode);
    }

    if (game && game.display !== GameDisplay.EMBEDDED) {
      this.toggleGameMode();
    }

    if (window.fcWidget) {
      window.fcWidget.hide();
    }
  }

  /** Open operator authentication for the launcher's window-level login request. */
  handleBlinkLoginRequired = (): void => {
    if (this.props.loggedIn) return;
    setModalPath({
      path: { type: PATH.LOGIN, modal: PATH.MODAL_TYPE },
      history: this.props.history,
      options: this.props.userModal,
    });
  };

  componentWillUnmount() {
    window.removeEventListener(BLINK_LOGIN_REQUIRED_EVENT, this.handleBlinkLoginRequired);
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

  close() {
    goToLobby(this.props.history, this.props.selectedPage, this.props.selectedTab);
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

  fetchData = async () => {
    const { settings, appState, fetchSettings } = this.props;

    if (window.pageYOffset > 0) {
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    }

    this.props.loadCasinoGames && this.props.loadCasinoGames();

    if (!settings?.clientManifest || !appState.casino.lobby?.studios) {
      if (!settings) {
        fetchSettings();
      }
      // The full lobby is about 1 MB; the studio's own list resolves this game's id long before it.
      const studioName = getOriginalsStudioName(settings?.clientManifest);
      if (studioName) {
        this.props.fetchProvisionalOriginalGames?.(studioName);
      }
      return;
    }

    this.setState({ loadingGames: true });

    try {
      const studios = appState.casino.lobby?.studios ?? {};

      const clientManifest = settings?.clientManifest;

      let parsedManifest;
      try {
        parsedManifest = clientManifest ? JSON.parse(clientManifest) : {};
      } catch (e) {
        parsedManifest = {};
      }

      const getOriginalsStudio = getStudioByName(studios, parsedManifest?.name || "");

      this.setState({ getOriginalsStudio: getOriginalsStudio });

      if (getOriginalsStudio?.id) {
        this.props.fetchGamesByStudioId(getOriginalsStudio.id);
      }
    } catch (error) {
      error;
    } finally {
      this.setState({ loadingGames: false });
    }
  };

  render() {
    // A resolved launch does not need to wait for unrelated lobby refreshes.
    const readyToRender = !!this.state.gameUrl && !!this.props.game && this.state.status !== LaunchUrlStatus.IN_PROGRESS;
    if (
      !readyToRender &&
      (this.props.status == CasinoStatus.NONE || this.props.status == CasinoStatus.LOADING || this.state.status == LaunchUrlStatus.IN_PROGRESS)
    ) {
      return (
        <div
          id="jsLoader"
          className="blink-js-loader"
        ></div>
      );
    } else if (this.state.countryBlocked) {
      return <GameCountryBlockedModal onClose={() => this.close()} />;
    } else if (this.state.providerUnavailableForUser) {
      return <GameProviderUnavailableModal onClose={() => this.close()} />;
    } else if (this.state.bonusBlocked) {
      return <GameBonusBlockedModal onClose={() => this.close()} />;
    } else if (this.state.userLimitBlocked) {
      return <GameUserLimitBlockedModal onClose={() => this.close()} />;
    } else if (this.state.showContributionInfo) {
      return (
        <ContributionInfoModal
          contributionFactor={this.state.contributionFactor}
          maxWagerDisplay={this.state.maxWagerDisplay}
          userLimitAmount={this.state.userLimitAmount}
          onBackToLobby={() => this.close()}
          onContinue={() => this.setState({ showContributionInfo: false, userLimitAmount: undefined })}
        />
      );
    } else if (this.state.userLimitAmount && this.state.userLimitAmount > 0) {
      return (
        <GameUserLimitInfoModal
          amount={this.state.userLimitAmount}
          onBackToLobby={() => this.close()}
          onContinue={() => this.setState({ userLimitAmount: undefined })}
        />
      );
    } else if (this.state.kycBlocked) {
      return <GameKycBlockedModal onClose={() => this.close()} />;
    } else if (this.state.currencyNotSupported) {
      return (
        <>
          {this.getMetaHelmet()}
          <GameCurrencyNotSupportedModal onBackToLobby={() => this.close()} />
        </>
      );
    } else if (this.state.status == LaunchUrlStatus.ERROR || (!this.props.game && this.props.status == CasinoStatus.DONE)) {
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
    } else if (this.getGameMode() == GameMode.LOGIN_TO_PLAY_FOR_REAL || (this.isPreviewMode() && !this.props.game?.externalId)) {
      return (
        <div
          className={"main-container"}
          id={"pageContainer"}
        >
          {this.getMetaHelmet()}

          <div className={"container login-to-play-container"}>
            <div className={"row casino-game-login-row"}>
              {this.props.game && (
                <CasinoGameThumbnail
                  // Remounted per game: the image molecule latches its own load error for the life
                  // of the instance, so a reused one renders nothing for the next game's picture.
                  key={this.props.game.id}
                  compact={false}
                  game={this.props.game}
                  loggedIn={false}
                  favourite={false}
                  // eslint-disable-next-line @typescript-eslint/no-empty-function
                  updateSearchValue={() => {}}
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

    if (!this.state.gameUrl) {
      return <div />;
    }

    if (!this.props.game) {
      return <div />;
    }

    return (
      <div>
        {this.getMetaHelmet()}
        {/* Remount only when the authenticated launch is ready, or immediately on logout. */}
        <BlinkCasinoGameComponent
          key={this.props.loggedIn && this.getLaunchToken() ? "session" : "preview"}
          launchUrl={this.state.gameUrl}
        />
      </div>
    );
  }
}

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loadCasinoGames: () => dispatch(loadCasinoGames() as any),
  hideSideMenu: () => dispatch(showSideMenu(false)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setShowBalance: (show: boolean) => dispatch(setShowBalance(show) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addPlayedGame: (game: CasinoGameInfo, pageId?: number) => dispatch(addPlayedGame(game, pageId) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toggleFavourite: (game?: CasinoGameInfo, pageId?: number) => game && dispatch(toggleFavouriteGame(game, pageId) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchGamesByStudioId: (studioId: number) => dispatch(fetchGamesByStudioId(studioId) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setGamesByStudio: (games: CasinoGameInfo[]) => dispatch(setGamesByStudio(games) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
  fetchProvisionalOriginalGames: (studioName: string) => (dispatch as AppDispatch)(fetchProvisionalOriginalGames(studioName)),
});
const mapStateToProps = (app: AppState, props: Props) => {
  let currency = app.user.activeCurrency ?? "";
  const balances = app.user.balances;
  if (!currency && balances && balances.length > 0) {
    if (balances[0].balance && balances[0].balance.currencyCode) {
      currency = balances[0].balance.currencyCode;
    }
  }
  const name = props.match.params.name;
  const selectedGame = app.casino.originalGames && app.casino.originalGames.find((game) => game.externalId === name);
  const gameId = selectedGame && selectedGame.id;
  // Until the lobby arrives, the Originals entry itself carries everything a launch needs.
  const game = (gameId && app.casino.lobby?.games?.[gameId]) || selectedGame;
  const isFavourite = !!getFavouritesBySelectedPage(app).find((g: CasinoGameInfo) => g.id == gameId);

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
    loadCasinoGames: () => loadCasinoGames(),
    currencyDefinition: getCurrencyDefinitionByCode(app, currency),
    showBalance: app.user.showBalance,
    isMobile: app.settings.mobile,
    appState: app,
    originalGames: app.casino.originalGames,
    originalGamesProvisional: app.casino.originalGamesProvisional,
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, dispatchToProps)(withRouter<AllProps, any>(BlinkCasinoGameView) as any);
