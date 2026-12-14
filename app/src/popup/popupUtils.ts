import { PopupPayload } from "../contenful/types";
import { Settings } from "../http/protocol";
import { localStorageKey } from "../user/ui/utils";

export const APP_INSTALL_POPUP_KEY = "appPopupSessionDisplayed";
export const APP_POPUP_DISPLAYED_TIMES = "appInstallPopupDisplayed";

const stopCountingInCurrentSession = () => {
  sessionStorage.setItem(APP_INSTALL_POPUP_KEY, "true");
};

const hasBeenCalledThisSession = () => {
  return sessionStorage.getItem(APP_INSTALL_POPUP_KEY) === "true";
};

export const shouldShowAppInstallPopup = (settings?: Settings): boolean => {
  if (hasBeenCalledThisSession()) {
    return false;
  }
  const noOfTimeBeforePromptingAgain = settings?.noOfTimeBeforePromptingAgain ?? 0;
  const delayAppInstallPopup = settings?.delayAppInstallPopup ?? 0;

  const localAppInstalled = localStorage.getItem("appinstalled");
  const appInstalled = localAppInstalled ? localAppInstalled == "true" : false;

  const appInstallPopUpDisplayed = localStorage.getItem(APP_POPUP_DISPLAYED_TIMES);
  let visits = appInstallPopUpDisplayed ? Number(appInstallPopUpDisplayed) : 0;

  visits++;
  stopCountingInCurrentSession();
  localStorage.setItem(APP_POPUP_DISPLAYED_TIMES, "" + visits);
  if (!appInstalled) {
    if (visits > delayAppInstallPopup) {
      if (visits - 1 == delayAppInstallPopup) {
        return true;
      } else if (noOfTimeBeforePromptingAgain != 0 && (visits - delayAppInstallPopup - 1) % noOfTimeBeforePromptingAgain == 0) {
        return true;
      }
    }
  }
  return false;
};

/**
 * Generic function to check if a popup should be shown.
 * Handles showOnlyOnce logic:
 * - showOnlyOnce = false: track in Redux state (runtime memory, resets on page reload)
 * - showOnlyOnce = true: track in localStorage (persists across reloads)
 *
 * @param popup - The popup payload to check
 * @param storageKey - The storage key prefix (e.g., "loginPopup", "visitPopup")
 * @param shownPopupId - The popup ID from Redux state (for showOnlyOnce=false)
 * @returns true if popup should be shown, false otherwise
 */
const shouldShowPopup = (popup: PopupPayload | undefined, storageKey: string, shownPopupId?: string): boolean => {
  if (!popup) {
    return false;
  }

  // Check if showOnlyOnce is explicitly true (not just truthy)
  // This handles cases where showOnlyOnce might be undefined, null, or false
  if (popup.showOnlyOnce === true) {
    // showOnlyOnce = true: use localStorage (persists across reloads)
    const popupLocalStorage = localStorageKey(storageKey);
    const popupStorageId = popupLocalStorage.get();

    // If ID matches, don't show (already shown before)
    // Compare as strings to handle both string and number IDs
    if (String(popupStorageId) === String(popup.id)) {
      return false;
    }

    // ID doesn't match or doesn't exist - can show
    return true;
  } else {
    // showOnlyOnce = false or undefined: use Redux state (runtime memory, resets on page reload)
    // If ID matches, don't show (already shown in this session)
    // Compare as strings to handle both string and number IDs
    if (shownPopupId && String(shownPopupId) === String(popup.id)) {
      return false;
    }

    // ID doesn't match or doesn't exist - can show
    return true;
  }
};

/**
 * Save popup ID to appropriate storage when popup is closed
 * @param popup - The popup payload that was closed
 * @param storageKey - The storage key prefix (e.g., "loginPopup", "visitPopup")
 * @param markShownCallback - Callback to mark popup as shown in Redux (for showOnlyOnce=false)
 */
export const savePopupClosed = (popup: PopupPayload | undefined, storageKey: string, markShownCallback?: (popupId: string) => void): void => {
  if (!popup || !popup.id) {
    return;
  }

  // Check if showOnlyOnce is explicitly true (not just truthy)
  if (popup.showOnlyOnce === true) {
    // showOnlyOnce = true: save to localStorage
    const popupLocalStorage = localStorageKey(storageKey);
    popupLocalStorage.set(popup.id);
  } else {
    // showOnlyOnce = false or undefined: mark in Redux (runtime memory, resets on page reload)
    if (markShownCallback) {
      markShownCallback(popup.id);
    }
  }
};

export const shouldShowLoginPopup = (popup?: PopupPayload, shownPopupId?: string): boolean => {
  return shouldShowPopup(popup, "loginPopup", shownPopupId);
};

export const shouldShowVisitPopup = (popup?: PopupPayload, shownPopupId?: string): boolean => {
  return shouldShowPopup(popup, "visitPopup", shownPopupId);
};
