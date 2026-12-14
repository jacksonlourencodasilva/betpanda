import { LoginResponseStatus } from "../http/protocol";
import { t } from "../i18n";

/**
 * Custom error class for SSO login errors that includes the LoginResponseStatus
 * This allows the error handler to evaluate the status and determine appropriate handling
 */
export class SsoLoginError extends Error {
  public readonly responseStatus: LoginResponseStatus;
  public readonly errorMessage?: string;
  public readonly responseContext?: string;

  constructor(message: string, responseStatus: LoginResponseStatus, errorMessage?: string, responseContext?: string) {
    super(message);
    this.name = "SsoLoginError";
    this.responseStatus = responseStatus;
    this.errorMessage = errorMessage;
    this.responseContext = responseContext;
  }
}

/**
 * Statuses that are eligible for user-friendly error handling in SSO flows
 * This array is the single source of truth for eligible statuses
 */
const ELIGIBLE_SSO_RESPONSE_STATUSES = [
  LoginResponseStatus.AUTHENTICATION_FAILED,
  LoginResponseStatus.BLOCKED,
  LoginResponseStatus.BLOCKED_COUNTRY,
  LoginResponseStatus.UNDER_AGE,
  LoginResponseStatus.SELF_EXCLUDED,
  LoginResponseStatus.LOGIN_DISABLED,
] as const;

/**
 * Type representing statuses that are eligible for user-friendly error handling in SSO flows
 * Derived from ELIGIBLE_SSO_RESPONSE_STATUSES to ensure type safety
 */
export type EligibleSsoResponseStatus = (typeof ELIGIBLE_SSO_RESPONSE_STATUSES)[number];

/**
 * Evaluates if a LoginResponseStatus is eligible for SSO error handling
 * Returns true if the status should be handled gracefully (e.g., shown in dialog)
 * Returns false if it's a critical error that should prevent SSO flow
 */
export const evaluateSsoResponseStatus = (status: LoginResponseStatus): status is EligibleSsoResponseStatus => {
  return (ELIGIBLE_SSO_RESPONSE_STATUSES as readonly LoginResponseStatus[]).includes(status);
};

export const SSO_STATUS_TRANSLATION_MAP: Record<EligibleSsoResponseStatus, string> = {
  [LoginResponseStatus.AUTHENTICATION_FAILED]: "", // Uses server message
  [LoginResponseStatus.BLOCKED]: "forms.user-blocked",
  [LoginResponseStatus.BLOCKED_COUNTRY]: "forms.country-blocked",
  [LoginResponseStatus.UNDER_AGE]: "forms.under-age",
  [LoginResponseStatus.SELF_EXCLUDED]: "forms.user-self-excluded",
  [LoginResponseStatus.LOGIN_DISABLED]: "forms.service-unavailable",
} as const;

/**
 * Gets the error message for an SSO response status
 * @param status - The eligible SSO response status
 * @param errorMessage - The error message from the server (may be a translation key like "forms.*" or plain text)
 * @returns The translated or server-provided error message
 */
export const getSsoErrorMessage = (status: EligibleSsoResponseStatus | undefined, errorMessage?: string): string => {
  if (!status) {
    // If server provides errorMessage, use it (may be a translation key or plain text)
    // Otherwise use i18n fallback
    return errorMessage || t("forms.sso.unknown-error");
  }

  // AUTHENTICATION_FAILED uses the server-provided message
  if (status === LoginResponseStatus.AUTHENTICATION_FAILED) {
    if (errorMessage) {
      return t(errorMessage);
    }
    return t("forms.sso.authentication-failed-fallback");
  }

  // Look up translation key from the map
  const translationKey = SSO_STATUS_TRANSLATION_MAP[status];

  if (translationKey) {
    return t(translationKey);
  }

  // Fallback
  return errorMessage || t("forms.sso.unknown-error");
};
