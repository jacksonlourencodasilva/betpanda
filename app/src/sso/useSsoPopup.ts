import { useCallback, useEffect, useRef } from "react";
import { getContainer } from "../ioc/IOCSetup";

interface PopupConfig {
  width: number;
  height: number;
  name: string;
  checkInterval: number;
}

const DEFAULT_CONFIG: PopupConfig = {
  width: 600,
  height: 700,
  name: "SSO Login",
  checkInterval: 500,
};

/**
 * Hook for managing SSO popup window lifecycle
 * Handles opening, monitoring, and cleanup of popup windows
 */
export const useSsoPopup = (config: Partial<PopupConfig> = {}) => {
  const popupRef = useRef<Window | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const configRef = useRef(config);

  // Update config ref when config properties change
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const openPopup = useCallback(
    (path: string) => {
      // Focus existing popup if already open
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.focus();
        return;
      }

      // Compute final config using latest configRef to ensure we always use current values
      const finalConfig = { ...DEFAULT_CONFIG, ...configRef.current };

      const baseUrl = getContainer().getHttpService().getBaseUrl();
      // Normalize URL to handle cases where baseUrl ends with / or path starts with /
      const normalizedBaseUrl = baseUrl.replace(/\/$/, "");
      const normalizedPath = path.replace(/^\//, "");
      const url = `${normalizedBaseUrl}/${normalizedPath}`;
      const left = (window.screen.width - finalConfig.width) / 2;
      const top = (window.screen.height - finalConfig.height) / 2;

      const popup = window.open(
        url,
        finalConfig.name,
        `width=${finalConfig.width},height=${finalConfig.height},left=${left},top=${top},resizable=yes,scrollbars=yes`,
      );

      if (!popup) {
        // Failed to open popup. Please allow popups for this site.
        return;
      }

      popupRef.current = popup;

      // Clean up existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      // Monitor popup closure
      intervalRef.current = setInterval(() => {
        if (popup.closed) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          popupRef.current = null;
        }
      }, finalConfig.checkInterval);
    },
    [], // Empty deps - we use refs which don't need to be in deps
  );

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
        popupRef.current = null;
      }
    };
  }, []);

  return openPopup;
};
