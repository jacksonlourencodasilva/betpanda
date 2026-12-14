import { useEffect } from "react";
import { getWidgetSlotDomId, WIDGET_SLOT_MOUNTED_EVENT, WidgetSlotId, WidgetSlotMountedDetail } from "./widgetSlotIds";
import { WIDGET_SLOT_COMPONENTS } from "./widgetSlotComponents";
import "./WidgetSlot.scss";

interface WidgetSlotProps {
  /**
   * The slot ID from WIDGET_SLOT_IDS constants.
   * This will be used to create the DOM ID: `widget-slot-${slotId}`
   *
   * @example
   * <WidgetSlot slotId={WIDGET_SLOT_IDS.MOBILE_HEADER} />
   */
  slotId: WidgetSlotId;
  /**
   * Re-notify loaded widgets of the current route when this slot mounts. For a slot that can mount
   * after the route change its widget was told about (lazy route, flag-gated view), so the widget gets
   * a second chance to find it. Every loaded widget receives the repeat `historyChange`, so opt in
   * only where a widget needs it.
   */
  notifyWidgetsOnMount?: boolean;
}

/**
 * WidgetSlot Component
 *
 * Renders an injection point for an external widget. By default it emits a
 * plain `<div class="widget-slot">` with a predictable id that the widget team
 * can query and inject into. If the slot needs a different host element or
 * extra props (className, layout, etc.), register a custom component for the
 * slot id in `widgetSlotComponents.tsx` — there is no per-call-site override.
 *
 * ## Usage
 *
 * ```tsx
 * <WidgetSlot slotId={WIDGET_SLOT_IDS.MOBILE_HEADER} />
 * ```
 *
 * ## Widget Team Integration
 *
 * The widget team can query these elements using the predictable ID pattern:
 *
 * ```javascript
 * const slot = document.querySelector('#widget-slot-mobile-header');
 * if (slot) {
 *   slot.innerHTML = '<my-widget></my-widget>';
 * }
 * ```
 */
export const WidgetSlot: React.FC<WidgetSlotProps> = ({ slotId, notifyWidgetsOnMount = false }) => {
  const id = getWidgetSlotDomId(slotId);
  const Custom = WIDGET_SLOT_COMPONENTS[slotId];

  useEffect(() => {
    if (notifyWidgetsOnMount) {
      window.dispatchEvent(new CustomEvent<WidgetSlotMountedDetail>(WIDGET_SLOT_MOUNTED_EVENT, { detail: { slotId } }));
    }
  }, [notifyWidgetsOnMount, slotId]);

  if (Custom) {
    return (
      <Custom
        id={id}
        data-testid={id}
      />
    );
  }

  return (
    <div
      id={id}
      className="widget-slot"
      data-testid={id}
    />
  );
};
