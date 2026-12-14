import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { captcha } from "better-auth/plugins";
import { jwt } from "better-auth/plugins";
import { twoFactor } from "better-auth/plugins";

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.SUPABASE_URL }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:8788",
  trustedOrigins: [process.env.APP_URL ?? "http://localhost:8788"],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    cookiePrefix: "bp",
    defaultCookieAttributes: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    },
  },
  user: {
    additionalFields: {
      uid: { type: "string", input: false, returned: true },
      country: { type: "string", input: false, returned: true },
      locale: { type: "string", input: false, defaultValue: "pt", returned: true },
      blocked: { type: "boolean", input: false, defaultValue: false, returned: true },
      blockedStatus: { type: "string", input: false, defaultValue: "NONE", returned: true },
      currentLevel: { type: "number", input: false, defaultValue: 0, returned: true },
      attributes: { type: "json", input: false, returned: true },
      settings: { type: "json", input: false, returned: true },
    },
  },
  plugins: [
    jwt(),
    twoFactor({ issuer: "Betpanda" }),
    captcha({ provider: "google-recaptcha", secretKey: process.env.RECAPTCHA_SECRET ?? "" }),
  ],
});
