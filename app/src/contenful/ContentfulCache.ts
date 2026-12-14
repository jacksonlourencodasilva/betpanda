import { ContentModelName } from "./types";

interface CmsCacheEntry<T> {
  data: T;
  timestamp: number;
}

/**
 * Bump when the cached payload SHAPE changes (e.g. a CMS mapping refactor). Entries
 * written under a previous version key are then ignored rather than deserialised into
 * a structure the current render code no longer expects — guards against a long-lived
 * client picking up new JS while still holding an old-shape cached payload.
 */
const CACHE_VERSION = "1";
const CACHE_KEY_PREFIX = `nano:cms:v${CACHE_VERSION}:`;

/**
 * Max age of a cached entry.
 *
 * We persist in localStorage (survives across tabs and sessions), not sessionStorage,
 * so the cache can speed up the *cold first load* — the case where the CMS round-trip
 * used to dominate LCP. The trade-off is that localStorage has no automatic expiry, so
 * without this bound an entry could be served indefinitely. The TTL caps how stale a
 * stale-while-revalidate paint can be; the entry is still revalidated against the CMS
 * on every read, so this only governs the worst-case staleness of the first paint.
 */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

function cacheKey(modelName: ContentModelName, locale: string, appMode: string, siteNameId: string): string {
  // Variant (locale/appMode/siteNameId) is part of the key so each variant coexists
  // in storage — switching language or app mode reads a different key and naturally
  // misses rather than serving content for the wrong variant.
  return `${CACHE_KEY_PREFIX}${modelName}:${locale}:${appMode}:${siteNameId}`;
}

export function writeCmsCache<T>(modelName: ContentModelName, payload: T, locale: string, appMode: string, siteNameId: string): void {
  try {
    const entry: CmsCacheEntry<T> = { data: payload, timestamp: Date.now() };
    localStorage.setItem(cacheKey(modelName, locale, appMode, siteNameId), JSON.stringify(entry));
  } catch {
    // QuotaExceededError or other storage errors — silently ignore
  }
}

export function readCmsCache<T>(modelName: ContentModelName, locale: string, appMode: string, siteNameId: string): T | null {
  try {
    const raw = localStorage.getItem(cacheKey(modelName, locale, appMode, siteNameId));
    if (!raw) return null;
    const entry: CmsCacheEntry<T> = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}
