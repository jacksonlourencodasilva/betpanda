const PRERENDER_READY_FALLBACK_MS = 10000;

// Prerender.io holds the crawler snapshot until window.prerenderReady flips to true
// (docs.prerender.io "wait for the page to be ready"). The per-page <head> is written by
// react-helmet only after the route view mounts, so the app has to announce readiness
// explicitly — otherwise a heavier route is snapshotted while the head still carries only
// the boot <title> and no description.
export const signalPrerenderReady = (): void => {
  if (typeof window !== "undefined") {
    window.prerenderReady = true;
  }
};

// A route that never renders MetaHelmet (or throws before it does) would otherwise leave
// the flag false indefinitely; cap the wait so a crawler is never held longer than this,
// falling back to Prerender.io's own timeout behaviour at worst.
export const schedulePrerenderReadyFallback = (timeoutMs: number = PRERENDER_READY_FALLBACK_MS): void => {
  if (typeof window === "undefined") {
    return;
  }
  window.setTimeout(signalPrerenderReady, timeoutMs);
};
