import { createSelector } from "reselect";
import { getContainer } from "../ioc/IOCSetup";
import { includeMenuItemForCountry } from "../ui/navigation/DesktopTopMenu";
import { isProductEnabled } from "../ui/navigation/MenuUtils";
import { getCountry, getSettings } from "./settings-selectors";
import { getUserCountry } from "./user-selectors";

export const getMobileMenuItems = createSelector([getSettings, getUserCountry, getCountry], (settings, country, ipCountry) => {
  const menu = getContainer().getSettingsService().getMenu();
  let menuItems = menu.items ? menu.items : [];
  menuItems = menuItems
    .filter((m) => includeMenuItemForCountry(m, country, ipCountry))
    .filter((m) => m.includeInMobileMenu && isProductEnabled(m.type, settings));
  return menuItems;
});
