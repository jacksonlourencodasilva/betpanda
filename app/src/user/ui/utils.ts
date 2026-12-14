import { useEffect, useRef, useState } from "react";
import { deviceDetect } from "react-device-detect";
import { DeviceOS } from "../../contenful/types";
import { CasinoPage, CasinoPageTab, CompositionRules, KycStatus, PasswordViolation, Settings } from "../../http/protocol";
import { LoginStatus, VerifyPrincipalStatus } from "../../http/Types";
import { t } from "../../i18n";
import { EMAIL_REGEXP_ALLOW_WILDCARD } from "./form";

export function ellipsisText(maxChars: number, text?: string) {
  if (!text) {
    return undefined;
  }
  if (text.length > maxChars) {
    return text.substr(0, maxChars) + "...";
  }
  return text;
}

export const toGrid = <T>(banners: T[], gridSize?: number): T[][] => {
  if (!gridSize) gridSize = 1;
  const grid: T[][] = [];
  let current = 0;
  for (let i = 0; i < banners.length; i++) {
    if (!grid[current]) grid.push([]);

    grid[current].push(banners[i]);

    if ((i + 1) % gridSize == 0) {
      current++;
    }
  }
  let fill = 0;
  if (banners.length % gridSize > 0) {
    fill = gridSize - (banners.length % gridSize);
  }
  if (fill > 0) {
    for (let i = 0; i < fill; i++) {
      grid[grid.length - 1].push(banners[i]);
    }
  }
  return grid;
};
export class Optional<E> {
  constructor(private o?: E) {}
  static of<E>(o: E) {
    return new Optional(o);
  }
  isEmpty() {
    return this.o === undefined;
  }
  static empty<E>(): Optional<E> {
    return new Optional<E>(undefined);
  }
  get(): E | undefined {
    if (this.o === undefined) {
      throw new Error("Optional is empty");
    }
    return this.o;
  }
}
export const normalizePhone = (phone: string | undefined) => {
  if (phone != undefined && !phone.startsWith("+")) {
    return "+" + phone;
  }
  return phone;
};

export const isEmpty = (str?: string): boolean => {
  return typeof str == "undefined" || str.trim().length == 0;
};
export function isRedirectToVerifyPrincipal(loginStatus?: LoginStatus, verifyEmailStatus?: VerifyPrincipalStatus) {
  return (
    loginStatus == LoginStatus.VERIFICATION_REQUIRED ||
    verifyEmailStatus === VerifyPrincipalStatus.IN_PROGRESS ||
    verifyEmailStatus === VerifyPrincipalStatus.READY
  );
}

export function isKycRequired(kycStatus?: KycStatus) {
  return kycStatus === KycStatus.NOT_STARTED || kycStatus === KycStatus.PENDING || kycStatus === KycStatus.REVIEW_NEEDED;
}

export function toSEOFriendlyString(str?: string) {
  if (!str) {
    return "";
  }
  return str.toLocaleLowerCase().replaceAll(" ", "-");
}
export const isValid = function (value: string | undefined, min = 0, max = Number.MAX_VALUE): boolean {
  if (min == 0 && !value) {
    return true;
  } else if (!value || value.trim().length < min || value.trim().length > max) {
    return false;
  } else {
    return true;
  }
};
export const goToLobby = (history: { push: (url: string) => void }, page?: CasinoPage, tab?: CasinoPageTab) => {
  let url = "";
  if (tab && page && page.defaultPage == false) {
    url = `/casino/page/${page.id}/${toSEOFriendlyString(page.name)}/${tab.id}/${toSEOFriendlyString(tab.name)}`;
  } else if (page && page.defaultPage == false) {
    url = `/casino/page/${page.id}/${toSEOFriendlyString(page.name)}`;
  } else if (tab) {
    url = `/casino/${tab.id}/${toSEOFriendlyString(tab.name)}`;
  } else {
    url = "/casino";
  }
  history.push(url);
};

// Used before the server-sourced policy descriptor has loaded, or when the container is not wired
// (bootstrap / tests). The server remains the sole enforcer, so these only shape client feedback.
export const DEFAULT_PASSWORD_MIN_LENGTH = 8;
export const DEFAULT_PASSWORD_MAX_LENGTH = 100;

// Character classes mirror the server's password policy exactly, so the form never accepts a password
// the server refuses or blocks one it accepts. They are Unicode general categories rather than ASCII
// ranges: "Å" is an uppercase letter and "٣" a number, as far as the server is concerned.
const PASSWORD_UPPERCASE_REGEXP = /\p{Lu}/u;
const PASSWORD_LOWERCASE_REGEXP = /\p{Ll}/u;
const PASSWORD_NUMBER_REGEXP = /\p{Nd}/u;
// Anything that is not a letter, combining mark or digit, not padding (whitespace, separators and
// invisible format/control characters), and not a codepoint that shows as blank or as a placeholder
// box (the blank Braille pattern U+2800, surrogates, private-use and unassigned codepoints). A no-break
// space, a zero-width space or the accent of a decomposed "é" therefore never satisfies the rule on its own.
const PASSWORD_SPECIAL_REGEXP = /[^\p{L}\p{M}\p{Nd}\p{Cs}\p{Co}\p{Cn}\u2800\s\p{Z}\p{Cf}\p{Cc}]/u;

export interface PasswordCompositionCheck {
  rule: keyof CompositionRules;
  pattern: RegExp;
  violation: PasswordViolation;
}

// In the server's order, so the form names the same rule the server would when several are missing,
// and the checklist lists them in that order too.
export const PASSWORD_COMPOSITION_CHECKS: PasswordCompositionCheck[] = [
  { rule: "uppercase", pattern: PASSWORD_UPPERCASE_REGEXP, violation: PasswordViolation.MISSING_UPPERCASE },
  { rule: "lowercase", pattern: PASSWORD_LOWERCASE_REGEXP, violation: PasswordViolation.MISSING_LOWERCASE },
  { rule: "number", pattern: PASSWORD_NUMBER_REGEXP, violation: PasswordViolation.MISSING_NUMBER },
  { rule: "special", pattern: PASSWORD_SPECIAL_REGEXP, violation: PasswordViolation.MISSING_SPECIAL },
];

// The first character class the operator requires that the value lacks. Undefined when no class is
// required — including while the policy descriptor is loading or failed to load, so the client never
// blocks on a rule the server may not enforce.
export const missingCompositionRule = (value: string, composition?: CompositionRules): PasswordViolation | undefined => {
  return PASSWORD_COMPOSITION_CHECKS.find(({ rule, pattern }) => composition?.[rule] && !pattern.test(value))?.violation;
};

// The client's own rule, shared by registration and reset so the two can never drift: the value is
// not blank and is not itself an email address. Length is applied separately by each caller from the
// policy descriptor, and the operator's required character classes through missingCompositionRule.
export const passwordComplexityValid = (value: string): boolean => {
  if (!value || value.trim().length === 0) {
    return false;
  }
  return !matches(value, EMAIL_REGEXP_ALLOW_WILDCARD);
};

// Client-owned blocking checks for reset: length bounds from the descriptor the caller passes, plus
// the shared not-blank and not-an-email rule. Registration blocks on the same rule and its own
// descriptor length, so both paths gate on one policy. Character classes are left to
// missingCompositionRule so a missing class gets its own message. The blocklist lives behind the
// validate endpoint and stays advisory; the server remains the sole enforcer.
export const isPasswordValid = function (
  value: string | undefined,
  minLength: number = DEFAULT_PASSWORD_MIN_LENGTH,
  maxLength: number = DEFAULT_PASSWORD_MAX_LENGTH,
): boolean {
  if (!value) return false;
  if (!isValid(value, minLength, maxLength)) {
    return false;
  }
  return passwordComplexityValid(value);
};

// Maps a server violation code to a player-facing message so registration and reset render the same
// wording per code. Returns undefined when there is no violation to surface.
export const passwordViolationMessage = (violation?: PasswordViolation, lengths?: { minLength?: number; maxLength?: number }): string | undefined => {
  switch (violation) {
    case PasswordViolation.COMMON:
      return t("user.password-error-too-common", undefined, "This password is too common — please choose a less predictable one.");
    case PasswordViolation.TOO_SHORT:
      return t("user.password-error-too-short", { minLength: lengths?.minLength ?? DEFAULT_PASSWORD_MIN_LENGTH }, "Password is too short.");
    case PasswordViolation.TOO_LONG:
      return t("user.password-error-too-long", { maxLength: lengths?.maxLength ?? DEFAULT_PASSWORD_MAX_LENGTH }, "Password is too long.");
    case PasswordViolation.MISSING_UPPERCASE:
      return t("user.password-error-missing-uppercase", undefined, "Password must contain an uppercase letter.");
    case PasswordViolation.MISSING_LOWERCASE:
      return t("user.password-error-missing-lowercase", undefined, "Password must contain a lowercase letter.");
    case PasswordViolation.MISSING_NUMBER:
      return t("user.password-error-missing-number", undefined, "Password must contain a number.");
    case PasswordViolation.MISSING_SPECIAL:
      return t("user.password-error-missing-special", undefined, "Password must contain a special character.");
    default:
      return undefined;
  }
};
export const getDateAsNumber = (d: Date | number | undefined) => {
  if (d) {
    if (typeof d == "number") {
      return d;
    } else {
      return d.getTime();
    }
  }
  return undefined;
};
export const hasIllegalCharacters = (value: string | undefined) => {
  return matches(value, /[$;!"#€%&/()?<>\\+´']/);
};
export const matches = (value: string | undefined, exp: RegExp): boolean => {
  if (!value) return false;
  return exp.test(value);
};

export const number = (value?: string) => (value && isNaN(Number(value)) ? false : true);

export const isBot = (userAgent: string) => {
  return /googlebot|Prerender|bingbot|yandex|baiduspider|twitterbot|facebookexternalhit|facebookscraper|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest\/0\.|pinterestbot|slackbot|vkShare|W3C_Validator|whatsapp|Slackbot-LinkExpanding|Slack-ImgProxy|Slackbot|Discordbot|TelegramBot|WhatsApp/i.test(
    userAgent,
  );
};

export const usePrevious = <T>(value: T): T | undefined => {
  const ref = useRef<T>();
  useEffect(() => {
    ref.current = value;
  });
  return ref.current;
};

export const isHomeScreen = () => {
  const homeScreen: boolean = window.matchMedia("(display-mode: fullscreen)").matches || window.matchMedia("(display-mode: standalone)").matches;
  return homeScreen;
};
export const detectDeviceOS = (): DeviceOS => {
  return (
    deviceDetect(window.navigator.userAgent ? window.navigator.userAgent : "").os ||
    deviceDetect(window.navigator.userAgent ? window.navigator.userAgent : "").osName ||
    "unknown"
  );
};

export default function useOnScreen(ref: React.RefObject<Element>) {
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIntersecting(entry.isIntersecting));

    if (ref.current) {
      observer.observe(ref.current);
    }
    // Remove the observer as soon as the component is unmounted
    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return isIntersecting;
}

export const localStorageKey = (key: string) => {
  return {
    get: () => localStorage.getItem(key),
    set: (value?: string) => {
      if (!value) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    },
    remove: () => sessionStorage.removeItem(key),
    exists: () => localStorage.getItem(key) != null,
  };
};

export const sessionStorageKey = (key: string) => {
  return {
    get: () => sessionStorage.getItem(key),
    set: (value?: string) => {
      if (!value) {
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
      }
    },
    remove: () => sessionStorage.removeItem(key),
    exists: () => sessionStorage.getItem(key) != null,
  };
};

export const selectText = (name: string) => {
  return {
    nameText: t("forms." + name + ".label"),
    invalidText: t("forms." + name + ".invalid"),
    helpText: t("forms." + name + ".help", {}, ""),
  };
};
export const checkboxText = (name: string) => {
  return {
    nameText: t("forms." + name + ".label"),
    invalidText: t("forms." + name + ".invalid"),
  };
};

export const throttle = <T extends (...args: unknown[]) => unknown>(func: T, limit: number): T => {
  let lastCall = 0;
  return ((...args: Parameters<T>) => {
    const now = new Date().getTime();

    if (now - lastCall < limit) {
      return;
    }
    lastCall = now;
    return func(...args);
  }) as T;
};

export interface FormatDateOptions {
  /** BCP47 locale for formatting; defaults to 'en-GB' (dd/MM) */
  locale?: string;
  /** Return value when input is null/undefined/invalid; defaults to '' */
  placeholder?: string;
  /** Include day? Defaults to true */
  showDay?: boolean;
  /** Include month? Defaults to true */
  showMonth?: boolean;
  /**
   * Include year?
   * - `'numeric'` for full year (e.g. 2025)
   * - `'2-digit'` for last two digits (e.g. 25)
   * Omit or leave `undefined` to skip year.
   */
  yearFormat?: "numeric" | "2-digit";
}

/**
 * Format a value into a custom date string like "dd/MM", "dd/MM/yy", or "dd/MM/yyyy".
 *
 * @param input – A `Date`, millisecond timestamp, or numeric/string timestamp.
 *                If `null`/`undefined`/invalid, returns the `placeholder`.
 * @param opts – Options to pick which fields, locale, and year format.
 * @returns A localized date string according to the specified fields.
 *
 * @example
 * ```ts
 * formatDate("1751462361000");
 * // → "31/12"        (day+month, no year)
 * ```
 *
 * @example
 * ```ts
 * formatDate(1751462361000, { yearFormat: 'numeric' });
 * // → "31/12/2025"   (full year)
 * ```
 *
 * @example
 * ```ts
 * formatDate("1751462361000", { yearFormat: '2-digit' });
 * // → "31/12/25"     (two-digit year)
 * ```
 *
 * @example
 * ```ts
 * formatDate(new Date(), {
 *   locale: "sv-SE",
 *   showDay: false,
 *   showMonth: true,
 *   yearFormat: "numeric",
 *   placeholder: "–"
 * });
 * // → "07/2025"      (month + full year, Swedish locale)
 * ```
 */
export const formatDate = (
  input?: Date | number | string,
  { locale = "en-GB", placeholder = "", showDay = true, showMonth = true, yearFormat }: FormatDateOptions = {},
): string => {
  if (input == null) return placeholder;

  const date = input instanceof Date ? input : new Date(Number(input));
  if (isNaN(date.getTime())) {
    return placeholder;
  }

  const formatOptions: Intl.DateTimeFormatOptions = {};
  if (showDay) {
    formatOptions.day = "2-digit";
  }
  if (showMonth) {
    formatOptions.month = "2-digit";
  }
  if (yearFormat) {
    formatOptions.year = yearFormat;
  }

  return new Intl.DateTimeFormat(locale, formatOptions).format(date);
};

/**
 * Returns whether to show fiat currency instead of crypto, using admin default until user toggles.
 *
 * @param attributes - User attributes containing displayFiatExchangeIfAvailable ("true" | "false")
 * @param settings - Admin settings containing displayFiatExchangeByDefault (boolean)
 * @returns true if fiat should be displayed, false otherwise
 */
export const shouldShowFiatValue = (attributes?: { [key: string]: string }, settings?: Settings) => {
  if (attributes?.displayFiatExchangeIfAvailable != null) {
    return attributes.displayFiatExchangeIfAvailable === "true";
  }
  return settings?.displayFiatExchangeByDefault ?? false;
};
