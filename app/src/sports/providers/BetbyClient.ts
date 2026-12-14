/* eslint-disable @typescript-eslint/ban-ts-comment */
import { Config, LaunchBetbyResponse } from "../../http/protocol";
import { Device } from "../../utils/Device";
import { isIosPWA } from "../../utils/isPwa";
import { getBetbyScriptLineConflict, loadBetbyScript, reloadForBetbyLineChange } from "./betby-script-loader";

export default class BetbyClientService {
  client: BTRenderer | undefined;
  onTokenExpiredCallback: (() => Promise<string | null>) | undefined;
  onLoginCallback: (() => void) | undefined;
  pushSearchParamCallback: ((path: string) => void) | undefined;
  onRegisterCallback: (() => void) | undefined;
  onRechargeCallback: (() => void) | undefined;
  onSessionRefreshCallback: (() => Promise<void>) | undefined;

  constructor(
    config: BetbyParamters,
    onTokenExpiredCallback?: () => Promise<string | null>,
    onLoginCallback?: () => void,
    pushSearchParamCallback?: (path: string) => void,
    onRegisterCallback?: () => void,
    onRechargeCallback?: () => void,
    onSessionRefreshCallback?: () => Promise<void>,
  ) {
    this.onTokenExpiredCallback = onTokenExpiredCallback;
    this.initializeClient(config).catch(() => {
      // Initialization failed - client will remain undefined
    });
    this.onLoginCallback = onLoginCallback;
    this.pushSearchParamCallback = pushSearchParamCallback;
    this.onRegisterCallback = onRegisterCallback;
    this.onRechargeCallback = onRechargeCallback;
    this.onSessionRefreshCallback = onSessionRefreshCallback;
  }

  private async initializeClient(config: BetbyParamters): Promise<void> {
    try {
      await this.waitForBTRenderer(config.scriptUrl);
      await this.waitForTargetElement();
      this.client = new BTRenderer().initialize(this.setConfig(config)) as BTRenderer;
    } catch (error) {
      throw new Error(`BTRenderer initialization failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private waitForBTRenderer(scriptUrl?: string): Promise<void> {
    if (getBetbyScriptLineConflict(scriptUrl)) {
      // The document holds another line's renderer and only a reload can replace it.
      // Rejecting stops initialisation running against that renderer while navigation commits.
      reloadForBetbyLineChange(scriptUrl);
      return Promise.reject(new Error("Betby line changed; reloading"));
    }
    void loadBetbyScript(scriptUrl).catch(() => {
      // Injection failures surface through the polling timeout below.
    });
    return new Promise((resolve, reject) => {
      // Check if BTRenderer is already available
      if (typeof BTRenderer !== "undefined") {
        resolve();
        return;
      }

      // Set up a polling mechanism to wait for BTRenderer
      const maxAttempts = 30; // 3 seconds (30 * 100ms)
      let attempts = 0;
      let timeoutId: NodeJS.Timeout;

      const checkBTRenderer = () => {
        attempts++;

        if (typeof BTRenderer !== "undefined") {
          if (timeoutId) clearTimeout(timeoutId);
          resolve();
        } else if (attempts >= maxAttempts) {
          reject(new Error("BTRenderer script failed to load within 3 seconds"));
        } else {
          timeoutId = setTimeout(checkBTRenderer, 100);
        }
      };

      checkBTRenderer();
    });
  }

  private waitForTargetElement(): Promise<void> {
    return new Promise((resolve) => {
      // Check if target element is already available
      const targetElement = document.getElementById("betby");
      if (targetElement) {
        resolve();
        return;
      }

      // Set up a polling mechanism to wait for target element
      const maxAttempts = 20; // 2 seconds (20 * 100ms)
      let attempts = 0;
      let timeoutId: NodeJS.Timeout;

      const checkTargetElement = () => {
        attempts++;

        const element = document.getElementById("betby");
        if (element) {
          if (timeoutId) clearTimeout(timeoutId);
          resolve();
        } else if (attempts >= maxAttempts) {
          // Create element dynamically if not found
          this.createTargetElement();
          resolve();
        } else {
          timeoutId = setTimeout(checkTargetElement, 100);
        }
      };

      checkTargetElement();
    });
  }

  private createTargetElement(): void {
    const betbyElement = document.createElement("div");
    betbyElement.id = "betby";
    betbyElement.style.width = "100%";
    betbyElement.style.height = "100vh";

    // Try to find a suitable parent element
    const suitableParent = document.querySelector(".betby-wrap") || document.querySelector('[class*="betby"]') || document.body;

    suitableParent.appendChild(betbyElement);
  }

  private setConfig(config: BetbyParamters): BetbyConfig {
    let betbyConfig: Partial<BetbyConfig> | undefined = undefined;

    if (config) {
      betbyConfig = this.handleConfig(config);
    }
    return {
      ...betbyConfig,
      target: document.getElementById("betby"),
      onTokenExpired: () => {
        return this.onTokenExpired();
      },
      onRouteChange: (path: string) => {
        this.pushSearchParam(path);
      },
      onLogin: () => {
        this.onLogin();
      },
      onRegister: () => {
        this.onRegister();
      },
      onRecharge: () => {
        this.reCharge();
      },
      onSessionRefresh: () => {
        return this.onSessionRefresh();
      },
    };
  }

  private handleConfig(parameters: BetbyParamters): Partial<BetbyConfig> {
    let config: Partial<BetbyConfig> = {};
    if (Device.isMobile()) {
      config = Object.assign(config, parameters.config, parameters.mobilOffsetConfig);
    } else {
      config = Object.assign(config, parameters.config, parameters.desktopOffsetConfig);
    }
    return config;
  }

  public unsubscribe() {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    (this.client as BTRenderer)?.kill();
  }

  public async updateClient(config: BetbyParamters): Promise<void> {
    this.unsubscribe();
    return this.initializeClient(config);
  }

  public async onTokenExpired() {
    if (this.onTokenExpiredCallback && typeof this.onTokenExpiredCallback === "function") {
      return await this.onTokenExpiredCallback();
    } else {
      return Promise.resolve(null);
    }
  }

  public reCharge() {
    if (this.onRechargeCallback) {
      this.onRechargeCallback();
    }
  }

  public pushSearchParam(path: string) {
    if (this.pushSearchParamCallback) {
      return this.pushSearchParamCallback(path);
    }
  }

  public onRegister() {
    if (this.onRegisterCallback) {
      return this.onRegisterCallback();
    }
  }

  public onLogin() {
    if (this.onLoginCallback) {
      return this.onLoginCallback();
    }
  }

  public async onSessionRefresh() {
    if (this.onSessionRefreshCallback && typeof this.onSessionRefreshCallback === "function") {
      return await this.onSessionRefreshCallback();
    }
  }
}

export interface BetbyConfig {
  brand_id?: string;
  token?: string | null;
  onTokenExpired: () => Promise<string | null>;
  themeName?: string;
  lang?: string;
  target: HTMLElement | null;
  betSlipOffsetTop?: number;
  betslipZIndex?: number;
  onRouteChange: (path: string) => unknown;
  onLogin: () => unknown;
  onRegister: () => unknown;
  onRecharge: () => unknown;
  onSessionRefresh: () => unknown;
}

export interface InitializeBetbyConfig {
  lang?: string;
  brand_id?: string;
  currency?: string;
  themeName?: string;
  token?: string | null;
  apiUrl?: string;
}

type OffsetConfig = Pick<Config, "betSlipOffsetBottom" | "betSlipOffsetTop" | "betSlipOffsetRight" | "betslipZIndex" | "stickyTop">;

export interface BetbyParamters {
  mobilOffsetConfig: OffsetConfig;
  desktopOffsetConfig: OffsetConfig;
  config: InitializeBetbyConfig;
  /**
   * Kept out of InitializeBetbyConfig: that object is spread verbatim into the vendor's
   * BTRenderer.initialize, which must carry only keys the vendor defines.
   */
  scriptUrl?: string;
}

export function handleConfig(fetchedConfig: LaunchBetbyResponse, lang: string): BetbyParamters {
  const mobilOffsetConfig: OffsetConfig = {};
  const desktopOffsetConfig: OffsetConfig = {};
  const config: InitializeBetbyConfig = {};
  let scriptUrl: string | undefined;

  try {
    if (fetchedConfig.config) {
      const { stickyTop, betSlipOffsetTop, betSlipOffsetBottom, betSlipOffsetRight, betslipZIndex } = fetchedConfig.config;
      const { stickyTopMobile, betSlipOffsetTopMobile, betSlipOffsetBottomMobile, betSlipOffsetRightMobile, betslipZIndexMobile } = fetchedConfig.config;

      desktopOffsetConfig.stickyTop = stickyTop;
      desktopOffsetConfig.betSlipOffsetTop = betSlipOffsetTop;
      desktopOffsetConfig.betSlipOffsetBottom = betSlipOffsetBottom;
      desktopOffsetConfig.betSlipOffsetRight = betSlipOffsetRight;
      desktopOffsetConfig.betslipZIndex = betslipZIndex;

      mobilOffsetConfig.stickyTop = stickyTopMobile;
      mobilOffsetConfig.betSlipOffsetTop = betSlipOffsetTopMobile;

      // This is a workaround for the iOS PWA bottom menu height, which is 75px.
      mobilOffsetConfig.betSlipOffsetBottom = isIosPWA() ? (betSlipOffsetBottomMobile ?? 0) + 20 : betSlipOffsetBottomMobile;

      mobilOffsetConfig.betSlipOffsetRight = betSlipOffsetRightMobile;
      mobilOffsetConfig.betslipZIndex = betslipZIndexMobile;

      config.lang = lang;
      config.brand_id = fetchedConfig.config.brand_id;
      config.currency = fetchedConfig.config.currency;
      config.themeName = fetchedConfig.config.themeName;
      config.token = fetchedConfig.token ? fetchedConfig.token : null;

      if (fetchedConfig.proxyUrl) {
        config.apiUrl = fetchedConfig.proxyUrl;
      }

      scriptUrl = fetchedConfig.config.scriptUrl;
    }
  } catch (error) {
    throw new Error("Invalid Config");
  }

  return { config: config, mobilOffsetConfig: mobilOffsetConfig, desktopOffsetConfig: desktopOffsetConfig, scriptUrl: scriptUrl };
}
