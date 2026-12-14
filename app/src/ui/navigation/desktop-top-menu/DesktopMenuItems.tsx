import { NavLink } from "react-router-dom";
import { BrandA } from "../../buttons/buttons";
import { isCasinoMenuItemActive, MenuItemData } from "../MenuUtils";
import { isCustomIconAvailable } from "./customIcons";

interface DesktopMenuItemsProps {
  items: MenuItemData[];
  /** Icons sit next to the link text only in the fixed side-menu layout. */
  showIcons: boolean;
}

function MenuItemIcon({ item, showIcons }: { item: MenuItemData; showIcons: boolean }): JSX.Element | null {
  const className = item.icon?.className;
  if (!showIcons || !isCustomIconAvailable(className)) {
    return null;
  }
  return <i className={className}></i>;
}

/** The top menu links: external items as plain anchors, internal ones as router links. */
export function DesktopMenuItems({ items, showIcons }: DesktopMenuItemsProps): JSX.Element {
  // The trailing space is part of the rendered class string that e2e XPath selectors match exactly.
  const linkClassName = `nav-link ${showIcons ? "nav-link-icon" : ""} `;

  return (
    <>
      {items.map((item) =>
        item.external ? (
          <BrandA
            key={item.name}
            href={item.url}
            className={linkClassName}
            target={item.target}
            data-testid={`top-menu-item-${item.name}`}
          >
            {item.text}
            <MenuItemIcon
              item={item}
              showIcons={showIcons}
            />
          </BrandA>
        ) : (
          <NavLink
            key={item.name}
            exact={true}
            activeClassName={"active"}
            to={item.url}
            href={item.text}
            className={linkClassName}
            data-testid={`top-menu-item-${item.name}`}
            isActive={(match, location) => isCasinoMenuItemActive(match, location, item)}
          >
            <MenuItemIcon
              item={item}
              showIcons={showIcons}
            />
            {item.text}
          </NavLink>
        ),
      )}
    </>
  );
}
