import React from "react";
import type { ReactElement } from "react";
import { useLocation } from "react-router";
import { NavLink } from "react-router-dom";
import { MenuItem } from "../../http/protocol";
import { toSEOFriendlyString } from "../../user/ui/utils";
import { BrandA } from "../buttons/buttons";
import { openFreshChat } from "../FreshChatWidget";
import { isCasinoMenuItemActive, mapMenuItem } from "./MenuUtils";

interface SideMenuFooterItemsProps {
  footerItems: MenuItem[];
  locale: string;
  onInstall?: () => void;
  onItemSelected?: () => void;
}

const testIdFor = (name?: string): string => `side-menu-footer-item-${toSEOFriendlyString(name)}`;

/**
 * The admin-configured "Sidebar footer menu" items as labelled side-menu links.
 * Support items open the chat and download-app items start the app install instead of navigating.
 *
 * @param footerItems - raw menu items; only those included in the sidebar menu are rendered
 * @param locale - locale used to pick each item's translated label
 * @param onInstall - starts the app install flow for download-app items
 * @param onItemSelected - called after any item is chosen, e.g. to close an overlay menu
 */
export default function SideMenuFooterItems({ footerItems, locale, onInstall, onItemSelected }: SideMenuFooterItemsProps): ReactElement {
  const location = useLocation();

  return (
    <>
      {footerItems
        .map((rawMenuItem) => mapMenuItem(rawMenuItem, locale, location.pathname))
        .map((processedMenuItem) => {
          if (!processedMenuItem) {
            return null;
          }
          // Operator-supplied class (e.g. custom-icon-*): skins target i[class^="custom-icon-"], so not the Icon atom.
          const icon = processedMenuItem.icon?.className && <i className={processedMenuItem.icon.className}></i>;
          const testId = testIdFor(processedMenuItem.name);

          if (processedMenuItem.supportLink) {
            return (
              <NavLink
                key={processedMenuItem.name}
                className={"nav-link submenu-link support-link"}
                to={"#"}
                onClick={() => {
                  openFreshChat();
                  onItemSelected?.();
                }}
                data-testid={testId}
              >
                {icon}
                {processedMenuItem.text}
              </NavLink>
            );
          }
          if (processedMenuItem.downloadAppLink) {
            return (
              <NavLink
                key={processedMenuItem.name}
                className={"nav-link submenu-link download-app-link"}
                to={"#"}
                onClick={(event) => {
                  event.preventDefault();
                  onInstall?.();
                  onItemSelected?.();
                }}
                data-testid={testId}
              >
                {icon}
                {processedMenuItem.text}
              </NavLink>
            );
          }

          return (
            <React.Fragment key={processedMenuItem.name}>
              {processedMenuItem.external && !processedMenuItem.subMenu && (
                <BrandA
                  className={"nav-link submenu-link"}
                  href={processedMenuItem.url}
                  target={processedMenuItem.target}
                  onClick={() => onItemSelected?.()}
                  data-testid={testId}
                >
                  {icon}
                  {processedMenuItem.text}
                </BrandA>
              )}
              {!processedMenuItem.external && !processedMenuItem.subMenu && (
                <NavLink
                  className={"nav-link submenu-link " + processedMenuItem.className}
                  to={processedMenuItem.url}
                  isActive={(match, location) => isCasinoMenuItemActive(match, location, processedMenuItem)}
                  activeClassName={"active"}
                  onClick={() => onItemSelected?.()}
                  data-testid={testId}
                >
                  {icon}
                  {processedMenuItem.text}
                </NavLink>
              )}
            </React.Fragment>
          );
        })}
    </>
  );
}
