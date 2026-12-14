import React, { useState, useEffect, useRef, useMemo, Ref } from "react";
import ReactDOM from "react-dom";
import { useSelector } from "react-redux";
import { getContainer } from "../../../../ioc/IOCSetup";
import { AppState } from "../../../../RootReducer";
import { getCurrencyDefinitions, getPreferredFiatExchange, showFiatValue } from "../../../../selectors/settings-selectors";
import { getActiveCurrencyCode, getLoggedIn } from "../../../../selectors/user-selectors";
import { CurrencyDefinition } from "../../../../http/protocol";
import { DefaultPageLoader } from "../../../../DefaultPageLoader";

interface BlinkLauncherProps extends React.HTMLAttributes<HTMLElement> {
  ref: Ref<HTMLElement>;
  game: string;
  token: string | null;
  currency: string | null;
  lang: string;
  theme: string;
  currencyData: {
    showFiat: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currencyDefinitions: any;
    preferredExchangeCurrency: string;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clientManifest?: any; // Optional clientManifest prop
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "blink-launcher": React.DetailedHTMLProps<BlinkLauncherProps, HTMLElement>;
    }
  }
}

interface BlinkCasinoGameProps {
  launchUrl: string;
  fullscreen?: boolean;
}

interface LaunchConfig {
  game?: string;
  token?: string | null;
  brand?: string;
  url?: string;
}

const BLINK_SCRIPT_BASE = "https://d1835mas0gwu6p.cloudfront.net/scripts";
const DEFAULT_THEME = "neobet"; // Define a default theme

/** Resolve a launcher script; API-base settings are not executable bundles. */
const buildBlinkLauncherUrl = (theme?: string, blinkLobbyUrl?: string): string => {
  const fromSettings = blinkLobbyUrl?.trim();
  if (fromSettings) {
    try {
      const url = new URL(fromSettings, window.location.origin);
      if (["http:", "https:"].includes(url.protocol) && /\.m?js$/i.test(url.pathname)) return fromSettings;
    } catch {
      // Invalid URLs cannot register the custom element; use the brand's deployment path.
    }
  }
  return `${BLINK_SCRIPT_BASE}/${theme || DEFAULT_THEME}/blink-launcher.umd.js`;
};

/** Resolve the brand before script loading starts; custom-element registration is global. */
function getManifestTheme(manifest?: string): string {
  try {
    const parsed: { short_name?: string } = JSON.parse(manifest || "{}");
    return parsed.short_name?.toLowerCase() || DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export const BlinkCasinoGameComponent: React.FC<BlinkCasinoGameProps> = ({ launchUrl }) => {
  const blinkLauncherRef = useRef<HTMLElement | null>(null);
  const loggedIn = useSelector(getLoggedIn);
  const settings = useSelector((state: AppState) => state.settings?.settings);

  // Parse launch configuration
  const parsedLaunchConfig = useMemo<LaunchConfig>(() => {
    try {
      return JSON.parse(launchUrl) || {};
    } catch {
      return {};
    }
  }, [launchUrl]);

  // State management
  const [gameConfig, setGameConfig] = useState(() => {
    const theme = parsedLaunchConfig.brand || getManifestTheme(settings?.clientManifest);
    return {
      game: parsedLaunchConfig.game || "limbo",
      token: loggedIn ? (parsedLaunchConfig.token ?? null) : null,
      lang: getContainer().getSettingsService().getActiveLocale().code || "en",
      theme,
      blinkUrl: parsedLaunchConfig.url || buildBlinkLauncherUrl(theme, settings?.blinkLobbyUrl),
    };
  });

  const [scriptState, setScriptState] = useState({
    loaded: false,
    initializing: true,
    error: null as Error | null,
  });

  // State for clientManifest
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [clientManifest, setClientManifest] = useState<any | undefined>(settings?.clientManifest);

  // Redux selectors for currency data
  const currencyData = useSelector((state: AppState) => ({
    showFiat: showFiatValue(state),
    currencyDefinitions: getCurrencyDefinitions(state),
    preferredExchangeCurrency: getPreferredFiatExchange(state),
  }));

  // NS-1906: source the active currency from Redux (set reliably on the balance response)
  // rather than depending on the lastSelectedCurrency localStorage key, which is now only
  // written on an explicit user selection. Falls back to the key for safety.
  const activeCurrencyCode = useSelector(getActiveCurrencyCode);

  const previewCurrency = useMemo(() => {
    if (loggedIn) return null;
    const defs = currencyData.currencyDefinitions ?? [];
    const visible = defs.find((c: CurrencyDefinition) => c.visible && c.code) ?? defs.find((c: CurrencyDefinition) => c.code);
    return visible?.code ?? null;
  }, [loggedIn, currencyData.currencyDefinitions]);

  const currency = loggedIn ? activeCurrencyCode || localStorage.getItem("lastSelectedCurrency") : previewCurrency;

  // Update clientManifest and theme state when settings change
  useEffect(() => {
    let parsedManifest;
    let themeFromManifest = DEFAULT_THEME;

    if (settings?.clientManifest) {
      try {
        parsedManifest = typeof settings?.clientManifest === "string" ? JSON.parse(settings?.clientManifest) : settings?.clientManifest;
        setClientManifest(parsedManifest);
        if (parsedManifest?.short_name) {
          themeFromManifest = parsedManifest.short_name.toLowerCase();
        }
      } catch (e) {
        setClientManifest({});
      }
    } else {
      setClientManifest({});
    }

    const resolvedTheme = parsedLaunchConfig.brand || themeFromManifest;
    setGameConfig((prevConfig) => ({
      ...prevConfig,
      theme: resolvedTheme, // Prioritize brand from launchUrl
      blinkUrl: parsedLaunchConfig.url || buildBlinkLauncherUrl(resolvedTheme, settings?.blinkLobbyUrl),
    }));
  }, [settings?.clientManifest, settings?.blinkLobbyUrl, parsedLaunchConfig.brand, parsedLaunchConfig.url]);

  useEffect(() => {
    const nextToken = loggedIn ? (parsedLaunchConfig.token ?? null) : null;
    setGameConfig((prev) => (prev.token === nextToken ? prev : { ...prev, token: nextToken }));
  }, [loggedIn, parsedLaunchConfig.token]);

  // Ensure React and ReactDOM globals are set early
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(window as any).React) (window as any).React = React;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(window as any).ReactDOM) (window as any).ReactDOM = ReactDOM;
  }, []); // Run only once on mount

  // Settings may replace the script URL without replacing the mounted game.
  useEffect(() => {
    return () => {
      const launcher = blinkLauncherRef.current as (HTMLElement & { destroy?: () => void }) | null;
      launcher?.destroy?.();
      blinkLauncherRef.current = null;
    };
  }, []);

  // Script registration is global, but listeners belong to this request.
  useEffect(() => {
    let cancelled = false;
    const chatButtonWrapper = document.querySelector<HTMLElement>(".chat-button-wrapper");
    const previousChatDisplay = chatButtonWrapper?.style.display ?? "";
    let script: HTMLScriptElement | undefined;

    const handleLoad = (): void => {
      if (cancelled) return;
      setScriptState({ loaded: true, initializing: false, error: null });
      if (chatButtonWrapper) chatButtonWrapper.style.display = "none";
    };
    const handleError = (): void => {
      if (cancelled) return;
      setScriptState({ loaded: false, initializing: false, error: new Error("Script load failed") });
    };

    if (window.customElements?.get("blink-launcher")) {
      handleLoad();
    } else {
      script = document.createElement("script");
      script.src = gameConfig.blinkUrl;
      script.async = true;
      script.addEventListener("load", handleLoad);
      script.addEventListener("error", handleError);
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      script?.removeEventListener("load", handleLoad);
      script?.removeEventListener("error", handleError);
      script?.remove();
      if (chatButtonWrapper) chatButtonWrapper.style.display = previousChatDisplay;
    };
  }, [gameConfig.blinkUrl]);

  // Handle loading state with improved theme handling
  if (scriptState.initializing || !gameConfig || (loggedIn && !currency) || !currencyData) {
    let themeForLoader = gameConfig.theme;
    if (clientManifest?.short_name) {
      themeForLoader = clientManifest.short_name.toLowerCase();
    }

    return (
      <div
        id="jsLoader"
        className="blink-js-loader"
      >
        {themeForLoader ? (
          <img
            src={`https://d1835mas0gwu6p.cloudfront.net/assets/themes/${themeForLoader}/thumbs/loader.png`}
            width="64"
            alt="Loader"
          />
        ) : (
          <DefaultPageLoader />
        )}
      </div>
    );
  }

  if (scriptState.error) {
    return (
      <div className="error-container">
        <p>Failed to load game. Please try again later.</p>
        <p>{scriptState.error.message}</p>
      </div>
    );
  }

  return (
    <div
      className={`blink-game-container ${scriptState.initializing ? "initialising" : ""}`}
      id="gameHeadWrapper"
    >
      <blink-launcher
        ref={(element): void => {
          if (element) blinkLauncherRef.current = element;
        }}
        game={gameConfig.game}
        token={gameConfig.token}
        currency={currency}
        lang={gameConfig.lang}
        theme={gameConfig.theme}
        currencyData={currencyData}
        clientManifest={clientManifest} // Pass clientManifest to the blink-launcher if needed
      />
    </div>
  );
};

export default BlinkCasinoGameComponent;
