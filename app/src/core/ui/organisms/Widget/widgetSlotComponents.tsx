import type { ComponentType } from "react";
import { WIDGET_SLOT_IDS, WidgetSlotId } from "./widgetSlotIds";

/**
 * Custom components for specific widget slots.
 *
 * The default <WidgetSlot/> renders a <div class="widget-slot"/>. When a slot
 * needs different layout (e.g. it must inherit a parent's flex sizing), register
 * a custom component here.
 *
 * Contract: the component MUST render the provided `id` (and `data-testid`) on
 * its outermost element so the widget team's DOM lookup
 * (`document.querySelector('#widget-slot-...')`) keeps working.
 */
export type WidgetSlotComponentProps = {
  id: string;
  "data-testid": string;
};

export type WidgetSlotComponent = ComponentType<WidgetSlotComponentProps>;

const ChatMobileNavbarSlot: WidgetSlotComponent = ({ id, "data-testid": testId }) => (
  <span
    id={id}
    data-testid={testId}
    className="mobile-menu-item"
  />
);

export const WIDGET_SLOT_COMPONENTS: Partial<Record<WidgetSlotId, WidgetSlotComponent>> = {
  [WIDGET_SLOT_IDS.CHAT__MOBILE_NAVBAR]: ChatMobileNavbarSlot,
};
