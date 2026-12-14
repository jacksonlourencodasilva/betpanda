/* eslint-disable no-console */
import { History } from "history";
import React, { Component, createRef } from "react";
import ReactDOM from "react-dom";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import {
  loadCasinoGames,
  getStudioByName,
  fetchGamesByStudioId,
  fetchProvisionalOriginalGames,
  getOriginalsStudioName,
  addPlayedGame,
  setGamesByStudio,
} from "../casino/CasinoActions";
import { Settings, CasinoGameInfo, CasinoStudio, LaunchCasinoGameResponse } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { showSideMenu } from "../navigation/NavigationActions";
import { AppDispatch, AppState } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import MetaHelmet from "../utils/MetaHelmet";
import { DefaultPageLoader } from "../DefaultPageLoader";

/**
 * Global JSX namespace declaration for custom HTML elements like 'blink-lobby'.
 * This allows TypeScript to recognize these elements and their specific props.
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "blink-lobby": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        lobby?: boolean;
        theme?: string;
        lang?: string;
        games?: CasinoGameInfo[]; // More specific type for games array
        token?: string | null;
      };
    }
  }
}

/**
 * Interface for props passed to the component that are not from Redux state or dispatch.
 */
interface OtherProps {
  history: History;
}

/**
 * Interface for props derived from Redux state using mapStateToProps.
 */
interface PropsFromState {
  loggedIn: boolean;
  settings?: Settings;
  casinoLobby?: AppState["casino"]["lobby"];
  originalGames: CasinoGameInfo[];
  originalGamesProvisional: boolean;
  clientManifestString?: string;
  currencyCode?: string;
}

/**
 * Interface for props derived from Redux dispatch using mapDispatchToProps.
 */
interface PropsFromDispatch {
  loadCasinoGames: () => void;
  fetchSettings: () => void;
  setGamesByStudio: (games: CasinoGameInfo[]) => void;
  fetchGamesByStudioId: (studioId: number, currentPageId?: number) => void;
  fetchProvisionalOriginalGames: (studioName: string) => void;
  addPlayedGame: (id: CasinoGameInfo, pageId?: number) => void;
  hideSideMenu: () => void; // Assumed to be `showSideMenu(false)`
}

/**
 * Combined type for all props of the OriginalsView component.
 */
type OriginalsViewProps = PropsFromState & PropsFromDispatch & OtherProps;

/**
 * Enum to represent the status of fetching the game launch URL.
 */
enum LaunchUrlStatus {
  NONE, // No fetch initiated
  IN_PROGRESS, // Fetch is currently ongoing
  SUCCESS, // Fetch completed successfully
  ERROR, // Fetch failed
}

/**
 * Interface for the state of the OriginalsView component.
 */
interface OriginalsViewState {
  scriptLoaded: boolean; // True if the blink-lobby script is loaded
  originalsStudio: CasinoStudio | undefined; // The identified "Originals" game studio
  loadingGames: boolean; // True if games for the studio are currently being fetched
  isFetchingLaunchUrl: boolean; // True if a launch URL for the lobby game is being fetched
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parsedClientManifest: any; // Parsed JSON of the client manifest string
  lobbyUrl?: string; // The raw URL returned from the launch API, expected to be JSON string
  launchStatus: LaunchUrlStatus; // Status of the launch URL fetch
  lobbyGameName: string; // Name of the game to be loaded in the lobby (e.g., "lobby")
  lobbyToken: string | null | undefined; // Authentication token for the lobby
  lobbyLang: string; // Language for the lobby
  lobbyTheme: string; // Theme for the lobby
  lobbyBlinkUrl: string; // The URL of the blink-lobby-launcher.js script
  displayLoaderInUI: boolean; // Controls actual visibility of the loader with a delay
}

/**
 * React Component for displaying Originals games. It handles loading the Blink Lobby
 * script, fetching game data, and managing the lobby's state based on user login and
 * game launch parameters.
 */
class OriginalsView extends Component<OriginalsViewProps, OriginalsViewState> {
  // Ref to the custom <blink-lobby> HTML element
  private blinkLauncherRef = createRef<HTMLElement>();
  // Reference to the dynamically created script element for cleanup
  private scriptElement: HTMLScriptElement | null = null;
  // Instance of the Settings Service from Inversion of Control container
  private settingsService = getContainer().getSettingsService();
  // Flag to prevent multiple simultaneous script loading attempts
  private isScriptLoading = false;
  // Flag to track if the initial data fetching sequence has been initiated
  private initialDataFetchSequenceInitiated = false;

  // Timeout ID for the loader hide delay to prevent flickering
  private loaderHideDelayTimeout: ReturnType<typeof setTimeout> | null = null;

  /**
   * Constructor for the OriginalsView component.
   * Initializes the component's state based on initial props.
   */
  constructor(props: OriginalsViewProps) {
    super(props);

    const initialManifest = this.parseManifest(props.clientManifestString);
    const initialLocale = this.settingsService.getActiveLocale().code || "en";
    const initialTheme = initialManifest?.short_name?.toLowerCase() || "";
    const initialScriptLoaded = !!document.getElementById("blink-lobby-script");

    // Determine the initial Blink Lobby script URL dynamically
    const initialBlinkUrl = this.determineInitialBlinkUrl(props.clientManifestString);

    const initialState: OriginalsViewState = {
      scriptLoaded: initialScriptLoaded,
      originalsStudio: undefined,
      loadingGames: false,
      isFetchingLaunchUrl: false,
      parsedClientManifest: initialManifest,
      lobbyUrl: undefined,
      launchStatus: LaunchUrlStatus.NONE,
      lobbyGameName: "lobby",
      lobbyToken: undefined,
      lobbyLang: initialLocale,
      lobbyTheme: initialTheme,
      lobbyBlinkUrl: initialBlinkUrl,
      displayLoaderInUI: false,
    };

    initialState.displayLoaderInUI = this.calculateNeedsLoader(props, initialState);
    this.state = initialState;
  }

  /**
   * Helper function to determine if the loader should be displayed.
   */
  calculateNeedsLoader = (props: OriginalsViewProps, state: OriginalsViewState): boolean => {
    const { scriptLoaded, originalsStudio, loadingGames, isFetchingLaunchUrl, lobbyToken } = state;
    const { loggedIn, originalGames } = props;

    return (
      !scriptLoaded ||
      !originalsStudio ||
      loadingGames ||
      isFetchingLaunchUrl ||
      (scriptLoaded && loggedIn && lobbyToken === undefined) ||
      originalGames.length === 0
    );
  };

  /**
   * Lifecycle method: Called after the component is mounted to the DOM.
   */
  componentDidMount() {
    if (this.props.loggedIn) {
      localStorage.setItem("lastProductUsed", "originals");
    }

    this.handleGlobals();
    window.addEventListener("navigate", this.handleNavigation);

    this.fetchDataSequentially(this.props);
    this.initialDataFetchSequenceInitiated = true;

    if (window.pageYOffset > 0) {
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
    }

    this.updateLobbyConfigState(this.props, this.state);
    this.ensureScriptLoaded();
    this.updateLoaderVisibility();
  }

  /**
   * Constructs the Blink Lobby script URL based on a given theme.
   * @param theme The theme name (e.g., "neobet").
   * @returns The fully-formed URL for the launcher script.
   */
  buildBlinkUrl = (theme: string): string => {
    // Check if we have a custom URL from settings
    const fromSettings = this.props.settings?.blinkLobbyUrl?.trim();

    if (fromSettings && fromSettings.length > 0) {
      // Validate that it's a proper JavaScript URL
      if (fromSettings.startsWith("http") && fromSettings.includes(".js")) {
        return fromSettings;
      }
      // If it's not a valid JS URL, fall through to hardcoded
    }

    // Fallback to hardcoded URL based on theme
    const effectiveTheme = theme || "neobet";
    return `https://d1835mas0gwu6p.cloudfront.net/scripts/${effectiveTheme}/blink-lobby-launcher.umd.js`;
  };

  /**
   * Determines the initial URL for the Blink Lobby script based on the client manifest.
   * Uses the theme from the manifest to construct the dynamic URL.
   */
  determineInitialBlinkUrl = (clientManifestString?: string): string => {
    const manifest = this.parseManifest(clientManifestString);
    const themeFromManifest = manifest?.short_name?.toLowerCase();
    // Use our new builder to construct the URL
    return this.buildBlinkUrl(themeFromManifest);
  };

  /**
   * Lifecycle method: Called after the component's state or props update.
   */
  componentDidUpdate(prevProps: OriginalsViewProps, prevState: OriginalsViewState) {
    const { loggedIn, clientManifestString, casinoLobby, originalGames, settings, currencyCode } = this.props;
    const { scriptLoaded, launchStatus, lobbyToken, originalsStudio, lobbyUrl, isFetchingLaunchUrl, lobbyBlinkUrl } = this.state;

    let needsDataFetch = false;
    let needsLobbyConfigUpdate = false;
    let needsLaunchUrlFetch = false;
    let needsScriptReload = false;

    if (prevProps.loggedIn !== loggedIn) {
      needsLaunchUrlFetch = loggedIn;
      needsLobbyConfigUpdate = true;
      if (loggedIn) {
        localStorage.setItem("lastProductUsed", "originals");
      } else {
        this.setState({ lobbyToken: null, launchStatus: LaunchUrlStatus.NONE, lobbyUrl: undefined });
      }
    }

    if (prevProps.clientManifestString !== clientManifestString) {
      const newParsedManifest = this.parseManifest(clientManifestString);
      this.setState({ parsedClientManifest: newParsedManifest }, () => {
        // We let updateLobbyConfigState handle the URL change based on the new manifest theme
        this.fetchDataSequentially(this.props);
        this.updateLobbyConfigState(this.props, this.state);
      });
      return;
    }

    if (prevProps.settings !== settings || prevProps.casinoLobby !== casinoLobby) {
      needsDataFetch = true;
      needsLobbyConfigUpdate = true;
      // If settings changed and we have blinkLobbyUrl, we need to reload the script
      if (prevProps.settings?.blinkLobbyUrl !== settings?.blinkLobbyUrl) {
        needsScriptReload = true;
      }
    }

    if (prevState.originalsStudio !== originalsStudio && originalsStudio) {
      if (this.needsLobbyOriginalGames(this.props) && !this.state.loadingGames && originalsStudio.id) {
        this.setState({ loadingGames: true });
        this.props.fetchGamesByStudioId(originalsStudio.id);
      }
    }

    if (prevProps.originalGames !== originalGames && originalGames.length > 0) {
      this.setState({ loadingGames: false });
      needsLaunchUrlFetch = true;
      needsLobbyConfigUpdate = true;
    }

    if (prevState.lobbyUrl !== lobbyUrl) {
      needsLobbyConfigUpdate = true;
    }

    if (prevState.lobbyBlinkUrl !== lobbyBlinkUrl && !scriptLoaded) {
      needsScriptReload = true;
    }

    // Settings can arrive after mount, and the first load attempt gives up without the manifest.
    if (!scriptLoaded && !this.isScriptLoading && clientManifestString && this.state.lobbyTheme && !document.getElementById("blink-lobby-script")) {
      needsScriptReload = true;
    }

    if (needsDataFetch) {
      this.fetchDataSequentially(this.props);
    }
    if (needsLobbyConfigUpdate) {
      this.updateLobbyConfigState(this.props, this.state);
    }
    if (needsScriptReload) {
      this.ensureScriptLoaded();
    }

    const lobbyGame = this.getLobbyGame(originalGames);
    if (
      scriptLoaded &&
      lobbyGame &&
      loggedIn &&
      !isFetchingLaunchUrl &&
      launchStatus !== LaunchUrlStatus.IN_PROGRESS &&
      (lobbyToken === undefined || lobbyToken === null || needsLaunchUrlFetch) &&
      currencyCode
    ) {
      if (launchStatus !== LaunchUrlStatus.SUCCESS || needsLaunchUrlFetch) {
        // this.initGame(lobbyGame);
      }
    }

    this.updateLoaderVisibility();
  }

  /**
   * Manages the visibility of the UI loader with a short delay.
   */
  updateLoaderVisibility = () => {
    const needsLoaderNow = this.calculateNeedsLoader(this.props, this.state);

    if (needsLoaderNow) {
      if (this.loaderHideDelayTimeout) {
        clearTimeout(this.loaderHideDelayTimeout);
        this.loaderHideDelayTimeout = null;
      }
      if (!this.state.displayLoaderInUI) {
        this.setState({ displayLoaderInUI: true });
      }
    } else {
      if (this.state.displayLoaderInUI && !this.loaderHideDelayTimeout) {
        this.loaderHideDelayTimeout = setTimeout(() => {
          const recheckNeedsLoader = this.calculateNeedsLoader(this.props, this.state);
          if (!recheckNeedsLoader) {
            this.setState({ displayLoaderInUI: false });
          }
          this.loaderHideDelayTimeout = null;
        }, 200);
      }
    }
  };

  /**
   * Fetches required data sequentially.
   */
  fetchDataSequentially = (props: OriginalsViewProps) => {
    const { settings, casinoLobby, clientManifestString } = props;
    const { originalsStudio, loadingGames } = this.state;

    if (!settings) {
      this.props.fetchSettings();
      return;
    }

    if (!casinoLobby?.studios) {
      this.props.loadCasinoGames();
      // The lobby mounts on the studio's own small list rather than waiting for the full lobby.
      const studioName = getOriginalsStudioName(clientManifestString);
      if (studioName) {
        this.props.fetchProvisionalOriginalGames(studioName);
      }
      return;
    }

    if (!originalsStudio) {
      const manifest = this.parseManifest(clientManifestString);
      const studioName = manifest?.name;
      if (studioName && casinoLobby.studios) {
        const foundStudio = getStudioByName(casinoLobby.studios, studioName);
        if (foundStudio) {
          this.setState({ originalsStudio: foundStudio });
        } else {
          console.warn("Could not find Originals studio by name:", studioName);
          console.warn(
            "Available studios:",
            Array.isArray(casinoLobby.studios) ? casinoLobby.studios.map((s) => s?.name || "unnamed") : "Not an array or undefined",
          );
          console.warn("Casino lobby studios:", casinoLobby.studios);
        }
      } else if (!studioName) {
        console.warn("Cannot find Originals studio: Studio name missing in parsed manifest.", manifest);
      }
      return;
    }

    if (originalsStudio && originalsStudio.id && this.needsLobbyOriginalGames(props) && !loadingGames) {
      this.setState({ loadingGames: true });
      this.props.fetchGamesByStudioId(originalsStudio.id);
    }
  };

  /** A provisional list skips the lobby's filters, so it is replaced once the lobby is in. */
  needsLobbyOriginalGames = (props: OriginalsViewProps): boolean => props.originalGames.length === 0 || props.originalGamesProvisional;

  /**
   * Lifecycle method: Called just before the component is unmounted.
   */
  componentWillUnmount() {
    this.restoreChatButton();
    this.handleGlobalsCleanup();
    window.removeEventListener("navigate", this.handleNavigation);
    if (this.loaderHideDelayTimeout) {
      clearTimeout(this.loaderHideDelayTimeout);
      this.loaderHideDelayTimeout = null;
    }
    if (this.scriptElement) {
      this.scriptElement.remove();
      this.scriptElement = null;
    }
  }

  /**
   * Parses a JSON string representing the client manifest.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parseManifest = (manifestString: string | undefined): any => {
    if (manifestString) {
      try {
        return JSON.parse(manifestString) || {};
      } catch (e) {
        console.error("Error parsing clientManifestString:", e, "Input:", manifestString);
      }
    }
    return {};
  };

  /**
   * Finds the "Lobby" game from a list of casino games.
   */
  getLobbyGame = (games: CasinoGameInfo[]): CasinoGameInfo | undefined => {
    return games.find((game) => game.name === "Lobby");
  };

  /**
   * Parses the `lobbyUrl` state, which is expected to be a JSON string.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getParsedLaunchConfig = (): any => {
    const { lobbyUrl } = this.state;
    if (!lobbyUrl) return {};
    try {
      return JSON.parse(lobbyUrl) || {};
    } catch (e) {
      console.error("Failed to parse lobbyUrl state (expected JSON string):", lobbyUrl, "Error:", e);
      return {};
    }
  };

  /**
   * Updates the lobby configuration state (theme, language, token, game name, Blink URL).
   */
  updateLobbyConfigState = (props: OriginalsViewProps, state: OriginalsViewState) => {
    const { loggedIn } = props;
    const { parsedClientManifest, lobbyToken: currentLobbyToken, lobbyGameName: currentGameName } = state;

    const parsedLaunchConfig = this.getParsedLaunchConfig();
    const activeLocaleCode = this.settingsService.getActiveLocale().code || "en";

    const themeFromManifest = parsedClientManifest?.short_name?.toLowerCase();
    const themeFromLaunch = parsedLaunchConfig?.brand?.toLowerCase();
    const finalTheme = themeFromLaunch || themeFromManifest || "neobet";

    // Use the builder function with the determined finalTheme
    const finalBlinkUrl = this.buildBlinkUrl(finalTheme);

    const finalToken = loggedIn ? (parsedLaunchConfig?.token ?? currentLobbyToken) : null;
    const finalGameName = parsedLaunchConfig?.game || currentGameName || "lobby";

    const newStateUpdates: Partial<OriginalsViewState> = {};

    if (state.lobbyGameName !== finalGameName) newStateUpdates.lobbyGameName = finalGameName;
    if (state.lobbyToken !== finalToken) newStateUpdates.lobbyToken = finalToken;
    if (state.lobbyLang !== activeLocaleCode) newStateUpdates.lobbyLang = activeLocaleCode;
    if (state.lobbyTheme !== finalTheme) newStateUpdates.lobbyTheme = finalTheme;

    if (state.lobbyBlinkUrl !== finalBlinkUrl) {
      newStateUpdates.lobbyBlinkUrl = finalBlinkUrl;
      newStateUpdates.scriptLoaded = false;
    }

    if (Object.keys(newStateUpdates).length > 0) {
      this.setState(newStateUpdates as Pick<OriginalsViewState, keyof OriginalsViewState>);
    }
  };

  /**
   * Hides the chat button element in the UI.
   */
  hideChatButton = () => {
    const chatButton = document.getElementById("chat-button");
    if (chatButton) {
      chatButton.style.display = "none";
    }
  };

  /**
   * Restores the chat button element visibility in the UI.
   */
  restoreChatButton = () => {
    const chatButton = document.getElementById("chat-button");
    if (chatButton) {
      chatButton.style.display = "block";
    }
  };

  /**
   * Ensures React and ReactDOM are available globally for the dynamically loaded script.
   */
  handleGlobals = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(window as any).React) (window as any).React = React;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(window as any).ReactDOM) (window as any).ReactDOM = ReactDOM;
  };

  /**
   * Cleans up global references if necessary.
   */
  handleGlobalsCleanup = () => {
    // No specific global cleanup needed.
  };

  /**
   * Ensures the Blink Lobby script is loaded into the DOM.
   */
  ensureScriptLoaded = () => {
    if (!this.props.clientManifestString || !this.state.lobbyTheme) {
      return;
    }

    const scriptId = "blink-lobby-script";
    const existingScript = document.getElementById(scriptId) as HTMLScriptElement;
    if (existingScript && existingScript.src === this.state.lobbyBlinkUrl && this.state.scriptLoaded) {
      this.hideChatButton();
      return;
    }

    if (existingScript && (existingScript.src !== this.state.lobbyBlinkUrl || !this.state.scriptLoaded)) {
      existingScript.removeEventListener("load", this.handleScriptLoad);
      existingScript.removeEventListener("error", this.handleScriptError);
      existingScript.remove();
      this.scriptElement = null;
      this.isScriptLoading = false;
    }

    if (this.isScriptLoading) {
      return;
    }

    this.isScriptLoading = true;
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = this.state.lobbyBlinkUrl;
    script.async = true;
    script.addEventListener("load", this.handleScriptLoad);
    script.addEventListener("error", this.handleScriptError);
    document.body.appendChild(script);
    this.scriptElement = script;
  };

  /**
   * Event handler for successful script loading.
   */
  handleScriptLoad = () => {
    this.isScriptLoading = false;
    this.setState({ scriptLoaded: true });
    this.hideChatButton();
  };

  /**
   * Event handler for script loading errors.
   */
  handleScriptError = (error: Event | string) => {
    console.error("Failed to load blink-lobby script:", this.state.lobbyBlinkUrl, error);
    console.error("Script error context:", {
      theme: this.state.lobbyTheme,
      settingsAvailable: !!this.props.settings,
      casinoLobbyAvailable: !!this.props.casinoLobby,
      clientManifestString: !!this.props.clientManifestString,
      lobbyBlinkUrl: this.state.lobbyBlinkUrl,
    });
    this.isScriptLoading = false;
    this.setState({ scriptLoaded: false, launchStatus: LaunchUrlStatus.ERROR });
  };

  /**
   * Handles navigation events originating from the Blink Lobby.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleNavigation = (event: any) => {
    const { history } = this.props;
    if (history && event.detail && typeof event.detail.pathname === "string" && event.detail.fromBlinkLobby === true) {
      const targetPath = event.detail.pathname.replace(/^\/[^/]+/, "");
      history.push(targetPath);
    }
  };

  /**
   * Fetches the launch URL for a given casino game.
   */
  fetchLaunchUrl = (game: CasinoGameInfo) => {
    this.setState({
      isFetchingLaunchUrl: true,
      lobbyUrl: undefined,
      launchStatus: LaunchUrlStatus.IN_PROGRESS,
    });

    if (this.props.currencyCode) {
      getContainer()
        .getCasinoService()
        .getGameLaunchUrl("" + game.id, this.props.currencyCode, false, this.state.lobbyLang)
        .then((launch: LaunchCasinoGameResponse) => {
          this.setState({
            lobbyUrl: launch.url,
            launchStatus: LaunchUrlStatus.SUCCESS,
            isFetchingLaunchUrl: false,
          });
        })
        .catch((error) => {
          // eslint-disable-next-line no-console
          console.error("Error fetching launch URL:", error);
          this.setState({
            launchStatus: LaunchUrlStatus.ERROR,
            isFetchingLaunchUrl: false,
          });
        });
    } else {
      console.warn("Cannot fetch launch URL: Currency code is missing.");
      this.setState({
        launchStatus: LaunchUrlStatus.ERROR,
        isFetchingLaunchUrl: false,
      });
    }
  };

  /**
   * Initiates the game launch process.
   */
  initGame = (game: CasinoGameInfo) => {
    this.fetchLaunchUrl(game);
    this.props.addPlayedGame(game);
  };

  /**
   * Renders the component's UI.
   */
  render() {
    const { originalGames } = this.props;
    const { scriptLoaded, parsedClientManifest, lobbyTheme, lobbyLang, displayLoaderInUI } = this.state;
    const showBlinkLobby = scriptLoaded && originalGames.length > 0;
    const metaTitle = `${parsedClientManifest?.short_name || "Casino"} - Original Games`;
    const locale = lobbyLang;
    const shouldRenderLoader = displayLoaderInUI && !showBlinkLobby;

    return (
      <>
        <div className="originalsView">
          <MetaHelmet
            title={metaTitle}
            description={t("meta.originals.description") || ""}
            keywords={t("meta.originals.keywords") || ""}
            lang={locale}
          />
          <div
            className="blink-game-container flex items-center justify-center min-h-screen bg-gray-900"
            id="gameHeadWrapper"
          >
            {shouldRenderLoader ? (
              <DefaultPageLoader />
            ) : (
              <blink-lobby
                ref={this.blinkLauncherRef}
                theme={lobbyTheme}
                lang={locale}
                games={originalGames}
              />
            )}
          </div>
        </div>
      </>
    );
  }
}

/**
 * Maps Redux state to component props.
 */
const mapStateToProps = (state: AppState): PropsFromState => {
  const currency = state.user.activeCurrency ?? "";
  return {
    loggedIn: !!state.user.user?.loggedIn,
    settings: state.settings.settings,
    currencyCode: currency,
    clientManifestString: state.settings.settings?.clientManifest,
    casinoLobby: state.casino.lobby,
    originalGames: state.casino.originalGames || [],
    originalGamesProvisional: !!state.casino.originalGamesProvisional,
  };
};

const mapDispatchToProps = (dispatch: Dispatch): PropsFromDispatch => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loadCasinoGames: () => dispatch(loadCasinoGames() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
  hideSideMenu: () => dispatch(showSideMenu(false)),
  setGamesByStudio: (games: CasinoGameInfo[]) => dispatch(setGamesByStudio(games)),
  // eslint-disable-next-line @typescript-eslint/no-namespace, @typescript-eslint/no-explicit-any
  fetchGamesByStudioId: (studioId: number, currentPageId?: number) => dispatch(fetchGamesByStudioId(studioId, currentPageId) as any),
  fetchProvisionalOriginalGames: (studioName: string) => (dispatch as AppDispatch)(fetchProvisionalOriginalGames(studioName)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addPlayedGame: (game: CasinoGameInfo, pageId?: number) => dispatch(addPlayedGame(game, pageId) as any),
});

export default connect(mapStateToProps, mapDispatchToProps)(OriginalsView);
