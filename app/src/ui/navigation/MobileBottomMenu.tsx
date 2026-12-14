import "./styles/MobileBottomMenu.scss";
import { useAppSelector } from "../../RootReducer";
import { getContainer } from "../../ioc/IOCSetup";
import { useDispatch } from "react-redux";
import { NavLink, Route, Switch, useHistory } from "react-router-dom";
import { AppMode } from "../../http/protocol";
import "../../assets/custom-icons/style.scss";
import { t } from "../../i18n";
import { showSideMenu } from "../../navigation/NavigationActions";
import { getMobileMenuItems } from "../../selectors/navigation-selectors";
import { isCasinoMenuItemActive, mapMenuItemData, MenuItemData } from "./MenuUtils";
import { WidgetSlot } from "../../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../../core/ui/organisms/Widget/widgetSlotIds";
import { Icon } from "../../core/ui/atoms/Icon/Icon";

export const MobileBottomMenu = () => {
  const dispatch = useDispatch();
  const menuItems = useAppSelector((state) => getMobileMenuItems(state));
  const lng = getContainer().getSettingsService().getActiveLocale().code ?? "";
  const displaySideMenu = useAppSelector((state) => state.navigation.isSideMenuExpanded);
  const history = useHistory();
  const appMode = useAppSelector((state) => state.user.appMode);
  const loggedIn = useAppSelector((state) => state.user.user?.loggedIn);

  return (
    <Switch>
      <Route
        exact
        path="/casino/play/:gameId/:provider"
      ></Route>
      <Route
        exact
        path="/casino/play/:gameId/:provider/:mode"
      ></Route>
      <Route
        exact
        path={"/blocked/:country"}
      ></Route>
      <Route
        exact
        path="/app"
      ></Route>
      <Route path={"/"}>
        <nav className={"bottom-menu " + (appMode != AppMode.NONE ? "app" : "")}>
          {menuItems &&
            menuItems
              .map((m) => mapMenuItemData(m, lng, history.location.pathname))
              .map((m: MenuItemData) => (
                <NavLink
                  key={"mm-" + m.name}
                  className={"mobile-menu-item"}
                  to={m.url}
                  activeClassName={"active"}
                  isActive={(match, location) => isCasinoMenuItemActive(match, location, m)}
                >
                  <div className={"icon"}>{m.icon?.name ? <Icon name={m.icon.name} /> : <i className={m.icon?.className ?? ""}></i>}</div>
                  <div className={"menu-text"}>{m.text}</div>
                </NavLink>
              ))}
          {/* The chat widget is only injected for logged-in players; an empty slot would still take an equal share of the row. */}
          {loggedIn && <WidgetSlot slotId={WIDGET_SLOT_IDS.CHAT__MOBILE_NAVBAR} />}
          {displaySideMenu && (
            <button
              className={"mobile-menu-item active"}
              onClick={() => {
                dispatch(showSideMenu(false));
              }}
            >
              <div className={"icon"}>
                <Icon name="materialMenu" />
              </div>
              <div className={"menu-text"}>{t("navmenu.menu")}</div>
            </button>
          )}
          {!displaySideMenu && (
            <button
              className={"mobile-menu-item"}
              onClick={() => {
                dispatch(showSideMenu(true));
              }}
            >
              <div className={"icon"}>
                <Icon name="materialMenu" />
              </div>
              <div className={"menu-text"}>{t("navmenu.menu")}</div>
            </button>
          )}
        </nav>
      </Route>
    </Switch>
  );
};
export default MobileBottomMenu;
