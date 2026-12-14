import { Settings } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";

/** Operator canonical overrides of one page, locale code to absolute URL. */
export type CanonicalOverridesType = { [locale: string]: string };

export interface CanonicalAlternateType {
  hrefLang: string;
  href: string;
}

export interface CanonicalLinksType {
  canonical: string;
  alternates: CanonicalAlternateType[];
}

export interface CanonicalLinksInputType {
  /** Locale-free canonical path of the resource. */
  path: string;
  activeLocale: string;
  /** Every served locale code, as the router's basename puts it in the URL. */
  locales: string[];
  overrides?: CanonicalOverridesType;
  origin: string;
  trailingSlash: boolean;
}

/** The canonical domain: the brand's Canonical Base Url setting, else the domain the page is served on. */
export const canonicalOrigin = (settings?: Settings): string => {
  const base = settings?.canonicalBaseUrl?.trim();
  return base ? base.replace(/\/+$/, "") : window.location.origin;
};

/** A brand's edge may redirect to slash URLs; a canonical keeps the slash as served so it never points at a redirect. */
export const servedWithTrailingSlash = (): boolean => {
  const { pathname } = window.location;
  return pathname !== "/" && pathname.endsWith("/");
};

const filledOverride = (overrides: CanonicalOverridesType | undefined, locale: string): string | undefined => {
  const override = overrides?.[locale]?.trim();
  return override ? override : undefined;
};

/**
 * The canonical of the page in its own language, and one hreflang alternate per served language
 * (its own included) plus x-default. Overrides are per language, so each alternate uses only its own
 * language's override; x-default never uses one, as it is the language-picking URL without a locale.
 */
export const buildCanonicalLinks = ({ path, activeLocale, locales, overrides, origin, trailingSlash }: CanonicalLinksInputType): CanonicalLinksType => {
  const slash = trailingSlash ? "/" : "";
  const localeUrl = (locale: string): string => filledOverride(overrides, locale) ?? `${origin}/${locale}${path}${slash}`;
  return {
    canonical: localeUrl(activeLocale),
    alternates: [...locales.map((locale) => ({ hrefLang: locale, href: localeUrl(locale) })), { hrefLang: "x-default", href: `${origin}${path}${slash}` }],
  };
};

/** The links of a page served now: the active and served locales, the canonical domain and the served trailing slash. */
export const servedCanonicalLinks = (path: string, settings?: Settings, overrides?: CanonicalOverridesType): CanonicalLinksType => {
  const settingsService = getContainer().getSettingsService();
  return buildCanonicalLinks({
    path,
    activeLocale: settingsService.getActiveLocale().code,
    locales: settingsService.getLocalesData().map((locale) => locale.code),
    overrides,
    origin: canonicalOrigin(settings),
    trailingSlash: servedWithTrailingSlash(),
  });
};
