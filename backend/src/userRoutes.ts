import { Hono } from "hono";
import { auth } from "./auth.js";

export const userRoutes = new Hono();

// Map a Better Auth user to the UserInfo shape the front expects.
function toFrontUser(user: any) {
  return {
    userUid: user.uid ?? user.id ?? null,
    blocked: user.blocked ?? false,
    emailVerified: user.emailVerified ?? false,
    newUser: user.newUser ?? false,
    blockedStatus: user.blockedStatus ?? "NONE",
    attributes: user.attributes ?? {},
    responseStatus: user.responseStatus ?? "SUCCESS",
    userSettings: user.settings ?? {},
    email: user.email ?? null,
    kycVerified: user.kycVerified ?? false,
    country: user.country ?? null,
    locale: user.locale ?? "pt",
    kycStatus: user.kycStatus ?? "NOT_STARTED",
    kycFunctions: user.kycFunctions ?? [],
    currencies: user.currencies ?? [],
    mfaStatus: user.mfaStatus ?? "DISABLED",
    phoneNumberVerified: user.phoneNumberVerified ?? false,
    principalVerified: user.principalVerified ?? false,
    oneTimeTokenLogin: user.oneTimeTokenLogin ?? false,
    currentLevel: user.currentLevel ?? 0,
  };
}

// POST /rest/user/authenticate
userRoutes.on("POST", "/authenticate", async (c) => {
  const body = await c.req.json();
  let res: any = null;
  try {
    res = await auth.api.signInEmail({
      body: { email: body.email, password: body.password },
    });
  } catch {
    return c.json({ error: "login failed" }, 401);
  }
  if (!res || !res.user) {
    return c.json({ error: "login failed" }, 401);
  }
  return c.json({ user: toFrontUser(res.user) });
});

// POST /rest/user/create-account
userRoutes.on("POST", "/create-account", async (c) => {
  const body = await c.req.json();
  let res: any = null;
  try {
    res = await auth.api.signUpEmail({
      body: { email: body.email, password: body.password, name: body.name },
    });
  } catch {
    return c.json({ error: "signup failed" }, 400);
  }
  if (!res || !res.user) {
    return c.json({ error: "signup failed" }, 400);
  }
  return c.json({ user: toFrontUser(res.user) });
});

// GET /rest/user/logout
userRoutes.on("GET", "/logout", async (c) => {
  try {
    await auth.api.signOut();
  } catch {
    // ignore
  }
  return c.json({});
});

// GET /rest/user/me
userRoutes.on("GET", "/me", async (c) => {
  const headers = c.req.header();
  let res: any = null;
  try {
    res = await auth.api.getSession({ headers });
  } catch {
    return c.json({ error: "not authenticated" }, 401);
  }
  if (!res?.user) {
    return c.json({ error: "not authenticated" }, 401);
  }
  return c.json({ uid: res.user.uid ?? res.user.id ?? null });
});

// GET /rest/user/details
userRoutes.on("GET", "/details", async (c) => {
  const headers = c.req.header();
  let res: any = null;
  try {
    res = await auth.api.getSession({ headers });
  } catch {
    return c.json({ error: "not authenticated" }, 401);
  }
  if (!res?.user) {
    return c.json({ error: "not authenticated" }, 401);
  }
  return c.json({ ...toFrontUser(res.user), loggedIn: true });
});

// GET /rest/user/settings
userRoutes.on("GET", "/settings", async (c) => {
  const headers = c.req.header();
  let res: any = null;
  try {
    res = await auth.api.getSession({ headers });
  } catch {
    return c.json({ error: "not authenticated" }, 401);
  }
  if (!res?.user) {
    return c.json({ error: "not authenticated" }, 401);
  }
  return c.json({ settings: res.user.settings ?? {} });
});
