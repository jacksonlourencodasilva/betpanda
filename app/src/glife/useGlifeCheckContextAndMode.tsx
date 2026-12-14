import { useEffect } from "react";

export const LOCALSTORAGE_APP_CONTEXT = "appContext";
export const LOCALSTORAGE_APP_MODE = "appMode";

/**
 * A list of localStorage keys that should be cleared if present.
 * This is used for cleaning up outdated or legacy entries on app load.
 */
const KEYS_TO_CLEANUP = [LOCALSTORAGE_APP_CONTEXT, LOCALSTORAGE_APP_MODE];

/**
 * @deprecated
 * This hook is a temporary safeguard and should be removed once
 * it has been confirmed that no users still rely on the
 * `appContext` or `appMode` localStorage keys.
 *
 * Check for specific legacy keys in localStorage and removes them if they exist.
 * This is intended as a cleanup step to prevent stale or incorrect persisted state
 * from affecting app behavior.
 *
 * Should be called once on app mount.
 *
 * @example
 * useGlifeCheckContextAndMode(); // Cleans up stale storage keys
 */
const useGlifeCheckContextAndMode = (): null => {
  useEffect(() => {
    KEYS_TO_CLEANUP.forEach((key) => {
      const value = localStorage.getItem(key);

      if (value !== null) {
        localStorage.removeItem(key);
      }
    });
  }, []);

  return null;
};

export default useGlifeCheckContextAndMode;
