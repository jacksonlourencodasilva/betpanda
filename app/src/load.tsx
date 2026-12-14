import "reflect-metadata";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ACTIVE_LOCALE_COOKIE, LocaleStatus } from "./bootstrap-utils";
import { mapStrapiAttributes } from "./contenful/ContentfulActions";
import ContentfulClientService from "./contenful/ContentfulClientService";
import StrapiClient from "./contenful/StrapiClient";
import { FacebookApi } from "./FacebookApi";
import { HttpService } from "./http/HttpService";
import { thirdPartyTrackingParamNames } from "./http/thirdPartyTracking";
import { setTrackingCookies } from "./http/trackingCookies";
import { JwtStore } from "./http/JwtStore";
import { Config } from "./http/Types";
import { pathWithoutTrackingSearchParams } from "./http/trackingSearchParams";
import { getTargetLanguagePath } from "./i18n";
import { getContainer, wireApplication } from "./ioc/IOCSetup";
import { getStore } from "./RootReducer";
import { restoreSessionOnBoot } from "./http/bootSessionRestore";
import { schedulePrerenderReadyFallback } from "./utils/prerenderReady";
import { DISABLE_TOASTS, SettingsService, SettingsWithSite } from "./settings/SettingsService";
import Cookies from "js-cookie";
import FingerprintJS, { Agent } from "@fingerprintjs/fingerprintjs";
import FingerprintJSPro, { Agent as AgentPro } from "@fingerprintjs/fingerprintjs-pro";
import { capturePokerLaunchQueryAtBootstrap } from "./poker/pokerLaunchQuery";

export function startApplication(
  config: Config,
  settings: SettingsWithSite,
  settingsService: SettingsService,
  httpService: HttpService,
  domain: string,
  contentfulService: ContentfulClientService,
  strapiClient: StrapiClient,
  promises: Promise<[string, LocaleStatus, string]>,
  finalStrapiUrl?: string,
) {
  // Must happen before start() reaches removeTrackingParametersFromUrl(), which rewrites the
  // query string once it matches a tracking parameter. The poker landing route is
  // lazily mounted and so always loses that race.
  capturePokerLaunchQueryAtBootstrap();
  start(config, settings, settingsService, httpService, domain, contentfulService, strapiClient, promises, finalStrapiUrl);
}
async function start(
  config: Config,
  settings: SettingsWithSite,
  settingsService: SettingsService,
  httpService: HttpService,
  domain: string,
  contentfulClientService: ContentfulClientService,
  strapiClient: StrapiClient,
  promises: Promise<[string, LocaleStatus, string]>,
  finalStrapiUrl?: string,
) {
  settingsService.setSettingsData(settings);

  let activeLocale;
  let targetLocale;
  let localeFromPath;
  try {
    const results = await promises;

    activeLocale = results[1].activeLocale;
    targetLocale = activeLocale?.code ?? "en";
    localeFromPath = results[1].localeFromPath;
  } catch {
    return;
  }

  //Load Fingerprint
  const fingerprintEnabled = settings.fingerprintEnabled;
  const fingerprintPublicKey = settings.fingerprintPublicKey;
  const fingerprintDomain = settings.fingerprintDomain;
  try {
    if (fingerprintEnabled && fingerprintDomain && fingerprintPublicKey) {
      // Initialize the agent on page load.
      FingerprintJSPro.load({
        apiKey: fingerprintPublicKey,
        endpoint: [`https://${fingerprintDomain}`, FingerprintJSPro.defaultEndpoint],
        scriptUrlPattern: [`https://${fingerprintDomain}/web/v<version>/<apiKey>/loader_v<loaderVersion>.js`, FingerprintJSPro.defaultScriptUrlPattern],
        region: "eu",
      }).then((agent: AgentPro) => {
        if (agent) {
          window.fingerprintPro = agent;
        }
      });
    }
    FingerprintJS.load().then((agent: Agent) => {
      if (agent) {
        window.fingerprint = agent;
      }
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.log("Failed to initialize fp", e);
  }

  let fb;
  if (settings && settings.facebookAppId && settings.facebookAppId != "") {
    try {
      fb = new FacebookApi(settings.facebookAppId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-function
      await fb.init(() => {});
    } catch {
      fb = new FacebookApi(undefined);
    }
  } else {
    fb = new FacebookApi(undefined);
  }

  //Set favicon from contentful.
  try {
    const strapiEnabled = strapiClient.isEnabled();
    if (strapiEnabled) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      strapiClient.fetchContent("global", activeLocale.code).then((r: any) => {
        if (r.data?.attributes) {
          const d = mapStrapiAttributes(r.data.attributes);
          let url = "";
          if (d.favicon) {
            url = d.favicon?.fields?.file?.url;
          }
          const link = document.createElement("link");
          link.type = "image/x-icon";
          link.rel = "shortcut icon";
          link.href = url;
          document.getElementsByTagName("head")[0].appendChild(link);
        }
      });
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      contentfulClientService.getEntries("global", activeLocale.code).then((data: any) => {
        if (data != undefined) {
          let url = "";
          if (data.items[0] && data.items[0].fields.favicon) {
            url = data.items[0].fields?.favicon?.fields?.file?.url;
          }
          const link = document.createElement("link");
          link.type = "image/x-icon";
          link.rel = "shortcut icon";
          link.href = url;
          document.getElementsByTagName("head")[0].appendChild(link);
        }
      });
    }
  } catch {
    // Failed to set favicon
  }

  // Used in development to detect IP. To be uncommented if any problems accours

  // let domain = ((document as any).domain.match(/[^\.]*\.[^.]*\.[^.]*$/) != null ? (document as any).domain.match(/[^\.]*\.[^.]*\.[^.]*$/)[0] : "") ;
  // if(domain.length == 0) {
  //     domain = (document as any).domain;
  // }

  // document.domain is Deprecated and its replaced with location.hostname.

  //cookie monster
  const domainValue = "domain=" + domain + ";";

  setTrackingCookies(domainValue, httpService, settings.thirdPartyTrackingParams).then(() => {
    removeTrackingParametersFromUrl(settings.thirdPartyTrackingParams);
  });
  if (!localeFromPath || localeFromPath != targetLocale) {
    if (localeFromPath) {
      const path = getTargetLanguagePath(localeFromPath, targetLocale);
      window.history.replaceState(null, "", path);
    } else {
      const path = `/${targetLocale}${document.location.pathname}${document.location.search}`;
      window.history.replaceState(null, "", path);
    }
    localeFromPath = targetLocale;
  }
  settingsService.setActiveLocale(activeLocale);

  Cookies.set(ACTIVE_LOCALE_COOKIE, activeLocale.code, { expires: 365, domain: domain, path: "/" });

  //Set title for page
  const title = settings.title ? settings.title : "";
  // appModeTitle only applies inside a Glife embedded session, a context not yet known at
  // bootstrap. MetaHelmet owns that decision once the context resolves; using it here would
  // leak it into every operator's normal browser tab (and stick if the app never mounts).
  document.title = title;

  // Backstop the app->prerender readiness handshake: if no view ever populates the per-page
  // head, release the crawler snapshot rather than letting it wait on the boot placeholder.
  schedulePrerenderReadyFallback();

  const iosTitle = document.createElement("meta");
  iosTitle.name = "apple-mobile-web-app-title";
  iosTitle.content = title;

  wireApplication(config, settings.contenfulSpaceId ?? "", settings.contentfulAccessToken ?? "", fb, finalStrapiUrl ?? settings.strapiApiUrl);

  // The 401 interceptor needs the auth mode to know a session-cookie 401 is
  // terminal (no refresh token to trade); the mode is only known now, after
  // settings loaded.
  getContainer().getHttpService().setSessionAuth(settings.sessionAuth);

  // Non-blocking boot-time session restore. SESSION mode reads the identity from the server
  // (the HttpOnly SESSION cookie is JS-invisible); JWT/DUAL mode trades its refresh cookie when a
  // prior login left a hint. See restoreSessionOnBoot for why each mode probes where it does.
  restoreSessionOnBoot({
    sessionAuth: settings.sessionAuth,
    hasRefreshHint: () => JwtStore.hasRefreshHint(),
    refresh: () => getContainer().getRefreshCoordinator().refresh(),
    dispatch: getStore().dispatch,
  });

  try {
    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.has(DISABLE_TOASTS)) {
      if (urlParams.get(DISABLE_TOASTS) == "true") {
        settingsService.setDisableToasts();
      } else {
        settingsService.removeDisableToasts();
      }
    }
  } catch {
    // Unable to set disable toasts
  }

  document.documentElement.lang = activeLocale.code;

  // Hide loader after app is ready
  const loader = document.getElementById("jsLoader");

  if (loader) {
    loader.classList.add("hidden");
    setTimeout(() => {
      loader.style.display = "none";
    }, 300); // Match transition duration
  }
  /*     if(settings && settings?.menu && settings?.menu?.settings && settings?.menu?.settings?.iconPack){
        addIconOverride(settings?.menu?.settings?.iconPack);
    } */
  const root = createRoot(document.getElementById("root") as HTMLElement);

  root.render(<App locale={localeFromPath} />);

  // If you want your app to work offline and load faster, you can change
  // unregister() to register() below. Note this comes with some pitfalls.
  // Learn more about service workers: https://bit.ly/CRA-PWA
  // serviceWorker.register();
}

// Runs only once setTrackingCookies() has saved the tracking params as cookies.
function removeTrackingParametersFromUrl(thirdPartyTrackingParams: string | undefined): void {
  const cleanedPath = pathWithoutTrackingSearchParams(window.location, new Set(thirdPartyTrackingParamNames(thirdPartyTrackingParams)));
  if (cleanedPath !== null) {
    window.history.replaceState(null, "", cleanedPath);
  }
}
