import { ReactNode, useEffect, useState } from "react";
import { Collapse } from "react-bootstrap";
import { NavLink, useLocation } from "react-router-dom";
import { BrandA } from "../buttons/buttons";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { MenuItemType } from "../../http/protocol";
import { MenuItemData, isCasinoMenuItemActive, isMenuItemActive } from "./MenuUtils";

interface SubmenuProps {
  menuItem: MenuItemData;
  close?: () => void;
}

export default function Submenu(props: SubmenuProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const toggleIsExpanded = () => {
    setIsExpanded((p) => !p);
  };
  const locaction = useLocation();
  useEffect(() => {
    if (locaction.hash) {
      const el = document.querySelector(locaction.hash);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, [locaction.pathname, locaction.search, locaction.hash]);

  const renderSubmenu = () => {
    if (props.menuItem && props.menuItem.subMenu && props.menuItem.subMenu.tabs) {
      const tabs = props.menuItem.subMenu.tabs.map((t, i) => {
        if (t.url?.startsWith("/")) {
          return (
            <NavLink
              key={i}
              onClick={() => {
                if (props.close) {
                  props.close();
                }
              }}
              className={"nav-link submenu-tab-link " + t.className}
              isActive={(match, location) => {
                if (location.search) {
                  return location.pathname + location.search == t.url;
                } else if (location.hash) {
                  return location.pathname + location.hash == t.url;
                } else {
                  return location.pathname == t.url;
                }
              }}
              to={t.url ?? ""}
            >
              {t.icon && <i className={"" + t.icon}></i>}
              {t.name}
            </NavLink>
          );
        } else {
          return (
            <BrandA
              key={i}
              className={"nav-link submenu-tab-link " + t.className}
              onClick={() => {
                if (props.close) {
                  props.close();
                }
              }}
              href={t.url ?? ""}
              target={t.target}
            >
              {t.icon && <i className={"" + t.icon}></i>}
              {t.name}
            </BrandA>
          );
        }
      });
      return (
        <div className={`submenu-container ${isExpanded ? "expanded-submenu-container" : ""}`}>
          <NavLink
            className={"nav-link submenu-link expandable " + props.menuItem.className}
            onClick={(e) => {
              if (props.menuItem.expandSubmenuOnly) {
                toggleIsExpanded();
                e.preventDefault();
              }
            }}
            isActive={(match, location) => {
              if (props.menuItem.subMenu?.tabs) {
                const isSubmenuTabActive = props.menuItem.subMenu.tabs.some((tab) => {
                  if (!tab.url) return false;

                  if (location.search) {
                    return location.pathname + location.search === tab.url;
                  } else if (location.hash) {
                    return location.pathname + location.hash === tab.url;
                  } else {
                    return location.pathname === tab.url;
                  }
                });

                if (isSubmenuTabActive) {
                  return true;
                }
              }

              // Typed product items (CASINO/SPORTSBOOK/POKER/RACING) highlight on
              // the whole section subtree, regardless of how the configured
              // menuItem.url is shaped (e.g. /casino/page/1/casino on nanoplatform).
              // Delegate to the shared section-root matcher in MenuUtils.
              switch (props.menuItem.type) {
                case MenuItemType.CASINO:
                case MenuItemType.SPORTSBOOK:
                case MenuItemType.POKER:
                case MenuItemType.RACING:
                  return isMenuItemActive(match, location, props.menuItem);
              }

              if (props.menuItem.url) {
                if (props.menuItem.url.startsWith("/casino")) {
                  const menuPath = props.menuItem.url;
                  const currentPath = location.pathname;

                  if (currentPath === menuPath) {
                    return true;
                  }

                  const menuPathParts = menuPath.split("/").filter(Boolean);
                  const currentPathParts = currentPath.split("/").filter(Boolean);

                  if (currentPathParts.length === menuPathParts.length + 1) {
                    return currentPath.startsWith(menuPath + "/");
                  }

                  return false;
                }

                if (location.search) {
                  return location.pathname + location.search === props.menuItem.url;
                } else if (location.hash) {
                  return location.pathname + location.hash === props.menuItem.url;
                } else {
                  return location.pathname === props.menuItem.url;
                }
              }

              return isCasinoMenuItemActive(match, location, props.menuItem);
            }}
            activeClassName={"active"}
            to={props.menuItem.expandSubmenuOnly ? "#" : (props.menuItem.url ?? "")}
          >
            <div
              className="nav-link-logo"
              onClick={() => {
                if (props.close) {
                  props.close();
                }
              }}
            >
              {props.menuItem.icon?.className && <i className={"" + props.menuItem.icon?.className}></i>}
              {props.menuItem.text}
            </div>
            <div
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                toggleIsExpanded();
              }}
            >
              {props.menuItem && props.menuItem.subMenu && Boolean(props.menuItem.subMenu.tabs.length) && <ChevronButton isExpanded={isExpanded} />}
            </div>
          </NavLink>
          <ExpandableSubMenu
            key={props.menuItem.url}
            isExpanded={isExpanded}
          >
            {tabs}
          </ExpandableSubMenu>
        </div>
      );
    }
  };

  return <div className="side-submenu-container">{renderSubmenu()}</div>;
}

interface ExpandableSubMenu {
  children: ReactNode | ReactNode[];
  isExpanded: boolean;
}

const ExpandableSubMenu = (props: ExpandableSubMenu) => {
  return (
    <Collapse in={props.isExpanded}>
      <div className={`expandeble-sub-menu ${props.isExpanded ? "expanded-sub-menu" : ""}`}>{props.children}</div>
    </Collapse>
  );
};

export const ChevronButton = ({ isExpanded }: { isExpanded: boolean }) => {
  return (
    <div className="submenu-chevron">
      <Icon name={isExpanded ? "materialExpandMore" : "materialChevronRight"} />
    </div>
  );
};
