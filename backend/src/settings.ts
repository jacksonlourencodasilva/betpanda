import { Hono } from "hono";

export const SYSTEM_SETTINGS = {
  casinoEnabled: true,
  sportsbookEnabled: true,
  pokerEnabled: true,
  racingEnabled: false,
  originalsEnabled: false,
  vouchersEnabled: false,
  bonusEnabled: false,
  sportsbookProvider: "BETBY",
  sessionAuth: false,
  tokenLoginEnabled: false,
  emailSignupAvailable: true,
  phoneSignupAvailable: false,
  mfaEnabled: true,
  loginThrottleEnabled: true,
  maxLoginCount: 5,
  loginRequestInterval: 0,
  loginRequestCoolDown: 0,
  reCaptchaSettings: { enabled: true },
  googleOneTapSettings: { enabled: false },
  fingerprintEnabled: false,
};

export const settingsRoutes = new Hono();

settingsRoutes.get("/", (c) => c.json(SYSTEM_SETTINGS));
