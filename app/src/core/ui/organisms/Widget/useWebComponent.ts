import { useCallback, useEffect, useRef, useState } from "react";
import { buildWidgetAttributes, WidgetAttributeData } from "./widgetAttributes.js";

interface UseWebComponentProps {
  /** The name of the web component to render (e.g., 'my-widget', 'custom-element') */
  webComponentName: string;
  /** URL of the JavaScript file that defines the web component. If undefined, assumes the script is already loaded. */
  scriptUrl?: string;
  /** Data to pass to the web component as HTML attributes */
  attributes: WidgetAttributeData;
}

/**
 * Global script cache to avoid duplicate loads of the same script across all widget instances
 * This ensures that if multiple widgets use the same script URL, it's only loaded once
 * Stores both the promise and the script element for cleanup
 */
interface ScriptCacheEntry {
  promise: Promise<void>;
  scriptElement: HTMLScriptElement;
}

const globalScriptCache = new Map<string, ScriptCacheEntry>();

/**
 * Custom hook for managing web component lifecycle
 *
 * This hook encapsulates all the logic needed to load external web components,
 * including script loading with caching, element creation, and attribute updates.
 * It uses multiple focused useEffects to handle different concerns separately.
 *
 * The hook automatically:
 * - Loads the external script (with global caching) if scriptUrl is provided
 * - Creates the web component element when the script is ready (or immediately if no scriptUrl)
 * - Updates attributes when the provided data changes
 * - Cleans up the element when the component unmounts
 * - Handles errors gracefully without breaking the app
 *
 * @param webComponentName - The name of the web component to render
 * @param scriptUrl - Optional URL of the JavaScript file that defines the web component. If undefined, assumes the script is already loaded.
 * @param attributes - Data to pass to the web component as attributes
 * @returns Ref to the container element where the web component will be rendered
 *
 * @example
 * ```tsx
 * const containerRef = useWebComponent({
 *   webComponentName: "my-widget",
 *   scriptUrl: "https://example.com/widget.js",
 *   attributes: { language: "SE" }
 * });
 * ```
 */
export const useWebComponent = ({ webComponentName, scriptUrl, attributes }: UseWebComponentProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLElement | null>(null);
  const appliedAttributeNamesRef = useRef<string[]>([]);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  /**
   * Loads a JavaScript file dynamically and caches the promise to avoid duplicate loads
   * Uses the global script cache to ensure scripts are only loaded once across all instances
   * Removes failed scripts from cache to allow retries
   */
  const loadScript = useCallback(async (scriptUrl: string): Promise<void> => {
    const cached = globalScriptCache.get(scriptUrl);
    if (cached) {
      return cached.promise;
    }

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;

    const promise = new Promise<void>((resolve, reject) => {
      script.onload = () => {
        resolve();
      };
      script.onerror = () => {
        // Remove failed script from cache to allow retries
        globalScriptCache.delete(scriptUrl);
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
        reject(new Error(`Failed to load script at url: ${scriptUrl}`));
      };
    });

    // Store both promise and script element for potential cleanup
    globalScriptCache.set(scriptUrl, { promise, scriptElement: script });
    document.head.appendChild(script);

    return promise;
  }, []);

  // Load script and handle errors gracefully
  useEffect(() => {
    // If no scriptUrl, assume script is already loaded and render immediately
    if (!scriptUrl) {
      setScriptLoaded(true);
      return;
    }

    let isCancelled = false;
    setScriptLoaded(false);

    const triggerLoadScript = async () => {
      try {
        await loadScript(scriptUrl);
        // Only update state if effect hasn't been cancelled
        if (!isCancelled) {
          setScriptLoaded(true);
        }
      } catch (error) {
        // Silently handle script loading errors - widget just won't render
        // This prevents unhandled promise rejections
        // Error is already logged by the browser's script.onerror handler
      }
    };

    triggerLoadScript();

    return () => {
      isCancelled = true;
    };
  }, [scriptUrl, loadScript]);

  // Create web component element after script loads
  useEffect(() => {
    if (!scriptLoaded || !containerRef.current) return;

    // Clean up existing element if any
    if (elementRef.current && elementRef.current.parentNode) {
      elementRef.current.remove();
    }

    const element = document.createElement(webComponentName);
    elementRef.current = element;
    appliedAttributeNamesRef.current = [];
    containerRef.current.appendChild(element);

    // Cleanup on unmount or when dependencies change (triggers disconnectedCallback automatically)
    return () => {
      if (elementRef.current && elementRef.current.parentNode) {
        elementRef.current.remove();
      }
      elementRef.current = null;
    };
  }, [scriptLoaded, webComponentName]);

  // Update attributes when they change
  useEffect(() => {
    const element = elementRef.current;
    if (element === null) return;

    const widgetAttributes = buildWidgetAttributes(attributes);
    // Own keys only: `in` would consult Object.prototype, and `constructor` is a legal attribute
    // name that passes the CMS name rules, so it would never be removed.
    const suppliedNames = new Set(Object.keys(widgetAttributes));

    // Drop attributes that are no longer supplied — the set of names is CMS-driven, so an
    // attribute removed in the CMS must also leave the element, which outlives this update.
    appliedAttributeNamesRef.current.filter((name) => !suppliedNames.has(name)).forEach((name) => element.removeAttribute(name));

    // Only write a genuinely changed value: setAttribute fires attributeChangedCallback even when
    // the value is byte-identical, and a widget may refetch on every such notification.
    Object.entries(widgetAttributes).forEach(([key, value]) => {
      const next = String(value);
      if (element.getAttribute(key) !== next) {
        element.setAttribute(key, next);
      }
    });

    appliedAttributeNamesRef.current = Array.from(suppliedNames);
  }, [attributes, scriptLoaded, webComponentName]);

  return containerRef;
};
