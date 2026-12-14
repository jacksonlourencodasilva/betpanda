import { useMemo } from "react";

import { useWebComponent } from "./useWebComponent";
import { WidgetCustomAttribute } from "./widgetAttributes";
import { getContainer } from "../../../../ioc/IOCSetup";
import "./WidgetLoader.scss";

interface WidgetLoaderProps {
  /**
   * The name of the web component to render (e.g., 'my-widget', 'custom-element')
   * This should match the exact tag name used in the web component definition
   */
  webComponentName: string;

  /**
   * Optional URL of the JavaScript file that defines the web component
   * The script should register a custom element using customElements.define()
   * If undefined, assumes the script is already loaded elsewhere
   */
  scriptUrl?: string;

  /**
   * Optional attributes authored per placement in the CMS, applied verbatim to the element
   * (e.g. `operator-slug="neobet"`). Platform-owned attributes always take precedence.
   */
  customAttributes?: WidgetCustomAttribute[];
}

/**
 * WidgetLoader component for dynamically loading and rendering web components.
 *
 * This component handles the loading of external JavaScript files that define web components
 * and renders them in a container. It automatically passes current app state (language, user data, etc.)
 * to the web component as HTML attributes, and the web component can react to changes using
 * the standard web component lifecycle methods.
 *
 * The component uses a custom hook (useWebComponent) to manage the complete web component
 * lifecycle including script loading, element creation, and attribute updates.
 *
 * @example
 * ```tsx
 * // With script URL
 * <WidgetLoader
 *   webComponentName="my-custom-widget"
 *   scriptUrl="https://example.com/widget.js"
 * />
 *
 * // Without script URL (script already loaded)
 * <WidgetLoader
 *   webComponentName="my-custom-widget"
 * />
 *
 * // With CMS-authored attributes
 * <WidgetLoader
 *   webComponentName="nova-raffle-page"
 *   customAttributes={[{ key: "operator-slug", value: "neobet" }]}
 * />
 * ```
 *
 * @example Web Component Integration
 * ```javascript
 * class MyWidget extends HTMLElement {
 *   static get observedAttributes() {
 *     return ['data-language'];
 *   }
 *
 *   attributeChangedCallback(name, oldValue, newValue) {
 *     if (name === 'data-language') {
 *       this.updateLanguage(newValue);
 *     }
 *   }
 * }
 * ```
 */
export const WidgetLoader: React.FC<WidgetLoaderProps> = ({ webComponentName, scriptUrl, customAttributes }) => {
  // Attributes to send to the widget
  const currentLanguageCode = getContainer().getSettingsService().getActiveLocale().code;

  // Memoised so a re-render alone does not re-run the hook's attribute effect. The effect also
  // skips unchanged values, so the two together keep attributeChangedCallback quiet.
  const attributes = useMemo(
    () => ({
      language: currentLanguageCode,
      customAttributes,
    }),
    [currentLanguageCode, customAttributes],
  );

  const containerRef = useWebComponent({
    webComponentName,
    scriptUrl,
    attributes,
  });

  return (
    <div
      ref={containerRef}
      className="widget-loader"
      data-testid="widget-loader"
    />
  );
};
