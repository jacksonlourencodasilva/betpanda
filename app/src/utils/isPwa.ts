import { isAndroid, isIOS } from "react-device-detect";

/**
 * Detect if the app is running in display-mode: standalone.
 */
export function isStandaloneMode() {
  return window.matchMedia?.("(display-mode: standalone)")?.matches;
}

/**
 * Detect if the app is running in display-mode: fullscreen (some Android PWAs).
 */
export function isFullscreenMode() {
  return window.matchMedia?.("(display-mode: fullscreen)")?.matches;
}

/**
 * Detect if the app is running as a PWA on Android in standalone or fullscreen display-mode.
 * This is useful for distinguishing between a regular web app and a PWA on Android devices.
 */
export function isAndroidPWA() {
  return isAndroid && (isStandaloneMode() || isFullscreenMode());
}

/**
 * Detect if the app is running in iOS Safari as a standalone PWA.
 */
export function isIosPWA() {
  return isIOS && (window.navigator as { standalone?: boolean }).standalone === true;
}

/**
 * General check if the app is running as a PWA (standalone or fullscreen display-mode, or iOS standalone).
 */
export function isPWA() {
  return isAndroidPWA() || isIosPWA();
}

/**
 * Check if the PWA has been installed on this device.
 *
 * Two signals are combined:
 * 1. display-mode check — currently running inside the PWA.
 * 2. deferredPrompt absence (non-iOS) — Chrome only fires "beforeinstallprompt" when the PWA
 *    is NOT installed. If that prompt was never offered (deferredPrompt is falsy) we treat the
 *    PWA as installed. iOS is excluded as it has no beforeinstallprompt support.
 */
export function isPwaInstalled(): boolean {
  if (isPWA()) return true;
  if (!isIOS && !window.deferredPrompt) return true;
  return false;
}
