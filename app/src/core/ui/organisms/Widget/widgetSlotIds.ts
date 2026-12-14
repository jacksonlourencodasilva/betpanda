/**
 * Widget Slot ID Constants
 *
 * This file contains all the available widget slot IDs that can be used throughout the application.
 * These IDs are used by the WidgetSlot component to create injection points for external widgets.
 *
 * IMPORTANT:
 * - Each slot ID must be unique across the entire application
 * - When adding a new slot, create a new constant here with descriptive name
 * - Use kebab-case for slot IDs (e.g., "mobile-header", "desktop-sidebar")
 * - The actual DOM ID will be prefixed with "widget-slot-" (e.g., "widget-slot-mobile-header")
 *
 * USAGE:
 * ```tsx
 * import { WIDGET_SLOT_IDS } from './widgetSlotIds';
 *
 * <WidgetSlot slotId={WIDGET_SLOT_IDS.MOBILE_HEADER} />
 * ```
 *
 * WIDGET TEAM INTEGRATION:
 * The widget team can query these elements using:
 * ```javascript
 * const slot = document.querySelector('#widget-slot-mobile-header');
 * if (slot) {
 *   slot.innerHTML = '<my-widget></my-widget>';
 * }
 * ```
 */

export const WIDGET_SLOT_IDS = {
  /**
   * Mobile header area - typically used for mobile-specific widgets
   * Location: MobileLoggedin.tsx
   */
  MOBILE_HEADER: "mobile-header",
  /**
   * Desktop header area - typically used for desktop-specific widgets
   * Location: Loggedin.tsx
   */
  DESKTOP_HEADER: "desktop-header",
  /**
   * Chat widget - Desktop header area to the right of profile button
   * Location: Loggedin.tsx (after account-button)
   */
  CHAT__DESKTOP_HEADER: "chat__desktop-header",
  /**
   * Chat widget - Mobile bottom navbar next to menu button
   * Location: MobileBottomMenu.tsx (before menu button)
   */
  CHAT__MOBILE_NAVBAR: "chat__mobile-navbar",
  /**
   * Poker play area - renders poker web component via widget
   * Location: PlayPoker.tsx (PokerViewWrapper)
   */
  POKER__PLAY: "poker__play",
  /**
   * Side menu - dedicated spot for a partner widget inside the side menu.
   * One slot id reused across both layout components and the mobile slide-in overlay.
   * Location: SideMenuAbsolute.tsx (after footer-items) and
   * SideMenuFixed.tsx (between footer-items and the language-wrapper-container).
   */
  SIDE_MENU: "side-menu",
  /**
   * Side menu (collapsed rail) - partner-widget slot shown only in the collapsed
   * fixed side-menu layout.
   * Location: SideMenuFixed.tsx CollapsedSidemenuContent (after the menu-divider,
   * before footer-items-collapsed).
   */
  SIDE_MENU_COLLAPSED: "side-menu-collapsed",
  /**
   * Casino game header - partner-widget slot at the left/start of the in-game header.
   * One slot id reused across both header implementations; they never coexist in the DOM
   * (CasinoGameView renders the desktop header inline, or MobileGameView when isMobile).
   * Location: CasinoGameView.tsx (start of the desktop search-section) and
   * MobileGameView.tsx (first element of mobile-game-view__header).
   */
  CASINO_GAME_HEADER: "casino-game-header",
  /**
   * Rewards Hub - full-width partner-widget slot below the last section. Hidden while
   * empty so it adds no section gap; re-notifies widgets on mount because the page is
   * flag-gated and can render after the route change.
   * Location: RewardsHubPage.tsx (last child of rewards-hub-page__sections, after BonusesSection).
   */
  REWARDS_HUB: "rewards-hub",
} as const;

/**
 * Type for widget slot IDs - ensures type safety when using slot IDs
 */
export type WidgetSlotId = (typeof WIDGET_SLOT_IDS)[keyof typeof WIDGET_SLOT_IDS];

/**
 * Helper function to get the full DOM ID for a widget slot
 * @param slotId - The slot ID from WIDGET_SLOT_IDS
 * @returns The full DOM ID with "widget-slot-" prefix
 *
 * @example
 * getWidgetSlotDomId(WIDGET_SLOT_IDS.MOBILE_HEADER) // returns "widget-slot-mobile-header"
 */
export const getWidgetSlotDomId = (slotId: WidgetSlotId): string => {
  return `widget-slot-${slotId}`;
};

/**
 * Dispatched on `window` when a slot opted in with `notifyWidgetsOnMount` mounts. Widgets locate
 * their slot when told about a route change, but such a slot can mount after that (lazy routes,
 * flag-gated content), so loaded widgets need a second chance to find it.
 */
export const WIDGET_SLOT_MOUNTED_EVENT = "widget-slot-mounted";

export interface WidgetSlotMountedDetail {
  slotId: WidgetSlotId;
}
