import { Hono } from "hono";
import { auth } from "./auth.js";
import { userRoutes } from "./userRoutes.js";
import { settingsRoutes } from "./settings.js";

const app = new Hono();

// Better Auth HTTP endpoints stay under /api/auth/*
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.route("/rest/user", userRoutes);
app.route("/rest/settings", settingsRoutes);

app.get("/health", (c) => c.text("ok"));

export default app;

import { serve } from "@hono/node-server";

const port = Number(process.env.PORT ?? 8788);
serve({ fetch: app.fetch, port });
