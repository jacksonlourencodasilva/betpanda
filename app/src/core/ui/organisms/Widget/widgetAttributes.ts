/**
 * Utility functions for building widget attributes
 *
 * This module centralizes the mapping of React app state to widget attributes,
 * making it clear what data is sent to external web components.
 *
 * The name rules below are authoring hygiene, not a trust boundary: the same Strapi block carries
 * the widget's `scriptUrl`, so an editor who can author a placement can already load arbitrary
 * JavaScript from any origin. What the rules buy is that a typo, a paste, or a copied snippet
 * cannot quietly turn a content edit into a broken page or a hijacked layout.
 */

/**
 * A single CMS-authored attribute for one widget placement
 *
 * Structurally identical to `StrapiWidgetAttribute` (`src/contenful/types.ts`) — kept separate so
 * the presentation seam does not import CMS types. Add a field to one, add it to the other.
 */
export interface WidgetCustomAttribute {
  /** Attribute name, applied verbatim (e.g. "operator-slug") */
  key: string;
  /** Attribute value; trimmed before it reaches the element */
  value: string;
}

/**
 * Input data interface for building widget attributes
 * Contains the current app state data that should be passed to widgets
 */
export interface WidgetAttributeData {
  /** Current app language code (e.g., "SE", "EN", "sv-SE") */
  language: string;
  /** CMS-authored attributes for this placement, applied verbatim */
  customAttributes?: WidgetCustomAttribute[];
}

/**
 * Output interface for widget HTML attributes
 *
 * The index signature is deliberate — the key set is CMS-driven and cannot be enumerated here. The
 * trade-off is that `attributes["typoed"]` type-checks as `string` while being `undefined` at
 * runtime; only `data-language` is guaranteed present.
 */
export type WidgetAttributes = Record<string, string> & {
  /** HTML attribute for the current language */
  "data-language": string;
};

/**
 * Attributes the platform supplies itself. Every widget can rely on these, so CMS content must not
 * be able to shadow them — the refused-name set below is derived from this object, which means
 * adding a platform attribute here cannot silently re-open shadowing.
 */
const buildPlatformWidgetAttributes = ({ language }: WidgetAttributeData): WidgetAttributes => ({
  "data-language": language,
});

const PLATFORM_OWNED_ATTRIBUTE_NAMES: ReadonlySet<string> = new Set(Object.keys(buildPlatformWidgetAttributes({ language: "" })));

/**
 * Attributes that belong to the host page rather than to the widget. Each one passes the name rules
 * and none is platform-owned, so each has to be refused explicitly: `style` alone is enough for a
 * placement to cover the viewport, and `id`/`class` let content reach into the app's own styling.
 */
const HOST_OWNED_ATTRIBUTE_NAMES: ReadonlySet<string> = new Set(["style", "class", "id", "slot", "part"]);

/**
 * Lowercase kebab/underscore names only. `setAttribute` lowercases names on HTML elements, so
 * allowing mixed case would make what the editor typed differ from what the widget observes.
 *
 * Kept byte-identical to the `regex` on `key` in nano-strapi's `general.widget-attribute`
 * component, which rejects a bad name at authoring time — the two are a pair, and this one is the
 * safety net for content authored before that validator existed.
 *
 * The leading `[a-z]` also refuses `__proto__`, so no CMS entry can reach `Object.prototype`. Worth
 * re-checking that if this is ever loosened.
 */
const VALID_ATTRIBUTE_NAME = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/;

/**
 * A custom element is an HTMLElement, so setAttribute("onclick", …) installs a working inline
 * handler — the one name rule that prevents a content edit from running code. The refusal covers
 * the whole `on*` namespace rather than a known-handler list: the list grows with every new DOM
 * event, and losing a name like `onboarding-step` costs far less than missing one added later.
 */
const isEventHandlerName = (name: string) => name.startsWith("on");

/**
 * Builds the CMS-authored portion of a widget's attributes.
 *
 * Entries whose name is empty, malformed, an event handler, platform-owned or host-owned are
 * dropped rather than reported — a mistyped attribute in the CMS must not break the page. On
 * duplicate names the last entry wins.
 *
 * @param entries - Attributes authored on this widget placement in the CMS
 * @returns Object with the accepted attributes
 *
 * @example
 * ```typescript
 * buildCustomWidgetAttributes([
 *   { key: "operator-slug", value: "neobet" },
 *   { key: "onclick", value: "alert(1)" },
 * ]);
 * // Returns: { "operator-slug": "neobet" }
 * ```
 */
export const buildCustomWidgetAttributes = (entries?: WidgetCustomAttribute[]): Record<string, string> => {
  const accepted: Record<string, string> = {};

  (entries ?? []).forEach((entry) => {
    const key = entry?.key?.trim();
    if (!key || !VALID_ATTRIBUTE_NAME.test(key)) {
      return;
    }
    if (isEventHandlerName(key) || PLATFORM_OWNED_ATTRIBUTE_NAMES.has(key) || HOST_OWNED_ATTRIBUTE_NAMES.has(key)) {
      return;
    }
    accepted[key] = entry.value?.trim() ?? "";
  });

  return accepted;
};

/**
 * Builds widget attributes from app state data
 *
 * This function centralizes the mapping between React app state and HTML attributes
 * that are passed to web components. It ensures type safety and makes it clear
 * what data is being sent to widgets.
 *
 * Platform-owned attributes are applied last so they win regardless of CMS content.
 *
 * @param data - The current app state data to send to widgets
 * @returns Object with widget attributes that can be set on web components
 *
 * @example
 * ```typescript
 * const attributes = buildWidgetAttributes({
 *   language: 'SE',
 *   customAttributes: [{ key: 'operator-slug', value: 'neobet' }]
 * });
 * // Returns: { "operator-slug": "neobet", "data-language": "SE" }
 *
 * // Apply to web component
 * Object.entries(attributes).forEach(([key, value]) => {
 *   element.setAttribute(key, value);
 * });
 * ```
 */
export const buildWidgetAttributes = (data: WidgetAttributeData): WidgetAttributes => {
  return {
    ...buildCustomWidgetAttributes(data.customAttributes),
    ...buildPlatformWidgetAttributes(data),
  };
};
