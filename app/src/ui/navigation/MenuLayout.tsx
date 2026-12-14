import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAndParseContent } from "../../contenful/ContentfulActions";
import { ContentModelName } from "../../contenful/types";
import { MenuPosition } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { setSideMenuPosition, showSideMenu, SIDE_MENU_DOCKED_BREAKPOINT } from "../../navigation/NavigationActions";
import { AppState } from "../../RootReducer";
import "./styles/MenuLayout.scss";
import "./styles/SideMenu.scss";

import AbsoluteLayout from "./SideMenuAbsolute";
import FixedLayout from "./SideMenuFixed";
interface MenuLayoutProps {
  children: ReactNode[] | ReactNode;
}

export default function MenuLayout(props: MenuLayoutProps) {
  const [position, setposition] = useState<MenuPosition | undefined>(undefined);

  const isExpanded = useSelector((app: AppState) => app.navigation.isSideMenuExpanded);
  const sideMenuContent = useSelector((app: AppState) => app.contentful.sideMenuContent);
  const dispatch = useDispatch();

  const fetchContent = useCallback(() => {
    const locale = getContainer().getSettingsService().getActiveLocale().code;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return dispatch(fetchAndParseContent(ContentModelName.SIDE_MENU_CONTENT, locale) as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settings = getContainer().getSettingsService().getMenu().settings;

  useLayoutEffect(() => {
    if (settings && settings.position) {
      if (settings.position == MenuPosition.FIXED && window.innerWidth >= SIDE_MENU_DOCKED_BREAKPOINT) {
        const menuState = localStorage.getItem("menustate");
        if (menuState != null) {
          const menuState = localStorage.getItem("menustate");
          dispatch(showSideMenu(menuState !== "off"));
        } else {
          dispatch(showSideMenu(true));
        }
      }
      if (window.innerWidth < SIDE_MENU_DOCKED_BREAKPOINT) {
        setposition(MenuPosition.ABSOLUTE);
      } else {
        setposition(settings.position);
      }

      dispatch(setSideMenuPosition(settings.position));
    }
    if (!sideMenuContent) {
      fetchContent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastDispatchedSideMenuState = useRef<boolean | null>(null);
  useEffect(() => {
    const handleResize = () => {
      if (settings?.position == MenuPosition.FIXED) {
        const isSideMenuHidden = window.innerWidth < SIDE_MENU_DOCKED_BREAKPOINT;
        if (lastDispatchedSideMenuState.current !== isSideMenuHidden) {
          lastDispatchedSideMenuState.current = isSideMenuHidden;
          if (isSideMenuHidden) {
            setposition(MenuPosition.ABSOLUTE);
            dispatch(showSideMenu(false));
          } else {
            setposition(MenuPosition.FIXED);
          }
        }
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [settings, dispatch]);

  switch (settings?.position) {
    case MenuPosition.ABSOLUTE:
      return <AbsoluteLayout isExpanded={isExpanded}>{props.children}</AbsoluteLayout>;
    case MenuPosition.FIXED:
      return (
        <FixedLayout
          position={position}
          isExpanded={isExpanded}
        >
          {props.children}
        </FixedLayout>
      );
    default:
      return <></>;
  }
}
