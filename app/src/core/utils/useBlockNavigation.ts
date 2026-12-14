import { useEffect } from "react";
import { useHistory } from "react-router-dom";

/**
 * React hook to block navigation and execute a callback with the next pathname.
 * Useful for showing confirmation dialogs or handling unsaved changes before navigation.
 *
 * The callback determines whether navigation should proceed:
 * - If the callback returns `false`, navigation is blocked.
 * - If the callback returns `undefined` (or nothing), navigation is allowed.
 *
 * @param callback - Function called with the attempted pathname. Should return `false` to block navigation, or `undefined` to allow.
 *
 * @example
 * useBlockNavigation((nextPath) => {
 *   // Show confirmation dialog or handle logic
 *   if (hasUnsavedChanges) return false; // block navigation
 *   // return nothing to allow navigation
 * });
 */
const useBlockNavigation = (callback: (pathname: string) => false | void): void => {
  const history = useHistory();

  useEffect(() => {
    const unblock = history.block((tx) => {
      // Only block navigation if callback returns false
      const shouldAllowNavigation = callback(tx.pathname);

      if (shouldAllowNavigation === false) {
        return false;
      }
    });

    return () => {
      unblock();
    };
  }, [history, callback]);
};

export default useBlockNavigation;
