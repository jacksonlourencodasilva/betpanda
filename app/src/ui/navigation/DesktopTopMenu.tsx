import clsx from "clsx";
import { Route, Switch, useLocation } from "react-router-dom";
import { MenuItem, MenuPosition } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import Loggedin from "../../layout/Loggedin";
import { showSideMenu } from "../../navigation/NavigationActions";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { getSelectedPage } from "../../selectors/casino-selectors";
import { DesktopLoggedOutActions } from "./desktop-top-menu/DesktopLoggedOutActions";
import { DesktopLogo } from "./desktop-top-menu/DesktopLogo";
import { DesktopMenuItems } from "./desktop-top-menu/DesktopMenuItems";
import { HamburgerIcon } from "./desktop-top-menu/HamburgerIcon";
import { HeaderAuthSlot } from "./header/HeaderAuthSlot";
import { resolveHeaderAuthState } from "./header/headerAuthState";
import { useActiveLanguage, useGlobalUnavailable, useHeaderContent } from "./header/useHeaderContent";
import { HEADER_SCROLLED_THRESHOLD_PX, useScrolledPast } from "./header/useScrolledPast";
import { mapMenuItemData } from "./MenuUtils";

import "./styles/NavMenu.scss";
import "./styles/MenuLayout.scss";

export function includeMenuItemForCountry(m: MenuItem, userCountry?: string, ipCountry?: string) {
  let countryCode = userCountry;
  if (!countryCode) {
    countryCode = ipCountry;
  }

  if (countryCode) {
    if (m.includeCountries) {
      const countries = m.includeCountries?.split(",");
      const include = countries.find((c) => c.trim().toUpperCase() == countryCode?.toUpperCase());
      return include ? true : false;
    } else if (m.excludeCountries) {
      const countries = m.excludeCountries?.split(",");
      const exclude = countries.find((c) => c.trim().toUpperCase() == countryCode?.toUpperCase());
      return exclude ? false : true;
    }
  } else if (!userCountry && (m.includeCountries || m.excludeCountries)) {
    return false;
  }
  return true;
}

/**
 * Desktop top navigation bar. Operator skins and e2e selectors target its ids, classes, nesting
 * and order, so the rendered markup must stay stable.
 */
export default function DesktopTopMenu(): JSX.Element | null {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();

  const loggedIn = useAppSelector((state) => state.user.user?.loggedIn);
  const global = useAppSelector((state) => state.contentful.global);
  const logoEnabled = useAppSelector((state) => state.settings.settings?.menu?.settings?.enableLogoTopMenu);
  const selectedPage = useAppSelector(getSelectedPage);
  const isLandingPage = useAppSelector((state) => state.navigation.isLandingPage);
  const userCountry = useAppSelector((state) => state.user.user?.country);
  const ipCountry = useAppSelector((state) => state.settings.country);
  const position = useAppSelector((state) => state.navigation.sideMenuPosition);

  useHeaderContent();
  const globalUnavailable = useGlobalUnavailable();
  const language = useActiveLanguage();
  const [scrolled, navRef] = useScrolledPast<HTMLElement>(HEADER_SCROLLED_THRESHOLD_PX);

  const menu = getContainer().getSettingsService().getMenu();
  if (!menu?.items) {
    return null;
  }

  const logo = logoEnabled ? global?.logo : undefined;
  const authState = resolveHeaderAuthState(loggedIn, !logoEnabled || !!logo || globalUnavailable);
  const isFixed = position === MenuPosition.FIXED;
  const items = menu.items
    .filter((item) => item.includeInDesktopMenu)
    .filter((item) => includeMenuItemForCountry(item, userCountry, ipCountry))
    .map((item) => mapMenuItemData(item, language, pathname, selectedPage));

  return (
    <Switch>
      <Route
        exact
        path="/app"
      ></Route>
      <Route
        exact
        path="/poker/desktop"
      ></Route>
      <Route
        exact
        path={"/blocked/:country"}
      ></Route>
      <Route path={"/"}>
        <nav
          ref={navRef}
          id="mainNav"
          data-testid="header"
          style={authState.headerPending ? { visibility: "hidden" } : undefined}
          className={clsx("main-menu-container header", { scrolled, "landing-page": isLandingPage })}
        >
          <div className={"navbar-nav"}>
            <div className={"desktop-top-menu-nav"}>
              {!isFixed && <HamburgerIcon onClick={() => dispatch(showSideMenu(true))} />}
              <DesktopMenuItems
                items={items}
                showIcons={isFixed}
              />
            </div>
            {global && logo && <DesktopLogo global={global} />}
            <div className={"desktop-user-panel"}>
              <HeaderAuthSlot
                authState={authState}
                loggedOut={<DesktopLoggedOutActions scrolled={scrolled} />}
                loggedIn={<Loggedin />}
              />
            </div>
          </div>
        </nav>
      </Route>
    </Switch>
  );
}
