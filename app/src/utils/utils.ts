import { AppContext, AppMode } from "../http/protocol";
import { EMAIL_QUERY_PARAM, PHONE_NUMBER_QUERY_PARAM, VERIFICATION_CHANNEL_PARAM } from "../ui/LoginForm";

export function getLoginPromptParams(email = "", phoneNumber = "", verificationChannel = "") {
  const params = new URLSearchParams();
  params.append(EMAIL_QUERY_PARAM, email);
  params.append(PHONE_NUMBER_QUERY_PARAM, phoneNumber);
  params.append(VERIFICATION_CHANNEL_PARAM, verificationChannel);
  return `?${params.toString()}`;
}

export type ContextClass = { particular: string; common: string };

export const getContextClass = (appContext?: AppContext, appMode?: AppMode): ContextClass => {
  const context = appContext?.toLowerCase();
  const mode = appMode?.toLowerCase() ?? AppMode.NONE.toLocaleLowerCase();
  return { particular: `context-${context}-mode-${mode}`, common: `context-${context}` };
};

/**
 * Checks if the current environment is a development environment.
 *
 * @constant True if running in development mode, false otherwise.
 */
export const IS_DEV_ENV: boolean = import.meta.env.DEV;

export const debounce = <T extends (...args: unknown[]) => void>(func: T, wait: number) => {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
};

export const getDeviceId = async () => {
  let deviceId = "";
  try {
    deviceId = (await window.fingerprint.get()).visitorId;
  } catch (e) {
    // Failed to get fingerprint id - silently continue with empty deviceId
  }
  return deviceId;
};
