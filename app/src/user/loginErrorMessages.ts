export const BAD_TOKEN_MESSAGE_KEY = "forms.bad-token";
export const SERVICE_UNAVAILABLE_MESSAGE_KEY = "forms.service-unavailable";

// The remember-me login fails at /app boot, possibly before translations have loaded.
const LOGIN_ERROR_FALLBACKS: Record<string, string> = {
  [BAD_TOKEN_MESSAGE_KEY]: "Your login has expired, please sign in again.",
  [SERVICE_UNAVAILABLE_MESSAGE_KEY]: "Service is currently unavailable, please try again later.",
  "forms.country-blocked": "Currently not available in your country",
  "forms.user-blocked": "Your account has been blocked, please contact support",
  "forms.under-age": "Minimum age requirement not met",
  "forms.user-self-excluded": "Your account is currently self-excluded. Please contact support if you have any questions.",
};

// A rejection can carry any status key or a raw server message, so unknown keys still get readable English.
export const loginErrorFallback = (messageKey: string): string => LOGIN_ERROR_FALLBACKS[messageKey] ?? LOGIN_ERROR_FALLBACKS[BAD_TOKEN_MESSAGE_KEY];
