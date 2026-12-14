// Addresses declared in App.tsx's outer <Switch>, ahead of the gate that wraps the rest of the
// app in <MenusLayout>. They are matched before that gate is ever consulted, so they are taken —
// but they belong to no route table, which leaves them invisible to the route merge that decides
// whether a configured address is still free. Unlisted, a configured route on one of them is
// accepted and then half-dead: the app's own component owns the depths it declares, the
// configured one owns the rest.
//
// A route declared without `exact` reaches its own path and every path beneath it, so it is
// spelled here with the `:rest*` suffix (zero-or-more segments under path-to-regexp v1) that
// carries that reach — a collision two segments down has to be visible too, not just one at the
// declared address.
//
// The declarations themselves stay inline in App.tsx, so this list is a copy;
// __tests__/standaloneRoutePaths.test.ts parses that source and fails when the two drift.
export const STANDALONE_ROUTE_PATHS: string[] = [
  "/mayaminiapp",
  "/mayaminiapp/login",
  "/glife",
  "/glife/external-link",
  "/glife/login",
  "/glife/reset-password",
  "/glife-landingpage",
  "/error-page/:errorType/:rest*",
  "/payment/exit/:result",
  "/login",
  "/playnow/login",
  "/signup",
  "/playnow/signup",
];
