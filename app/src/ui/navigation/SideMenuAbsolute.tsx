import React, { ReactNode, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";
import { NavLink } from "react-router-dom";
import { BaseContent, InfoPagePayload, StyledText, StyledTextList } from "../../contenful/types";
import { AppMode } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { StyledTextComponent } from "../../landingpage/pagesection/HeroBannerTwoColumnsComponent";
import { showSideMenu } from "../../navigation/NavigationActions";
import { useClickOutside } from "../../onboardingpage/modalview/utils";
import { AppState } from "../../RootReducer";
import { getIsGlifeContext } from "../../selectors/settings-selectors";
import { getAppMode } from "../../selectors/user-selectors";
import AppInstallComponent, { useAppInstall } from "../AppInstallComponent";
import AppInstallPopUp from "../AppInstallPopUp";
import { BrandA } from "../buttons/buttons";
import { openFreshChat } from "../FreshChatWidget";
import LanguageMenu from "../language/LanguageMenu";
import { includeMenuItemForCountry } from "./DesktopTopMenu";
import { SiteHeader } from "./header/SiteHeader";
import { MenuCloseButton } from "./Menu";
import SideMenuComponents from "./menucomponents/SideMenuComponents";
import { contentfulImageUrl } from "./menucomponents/SideMenuContent";
import { isCasinoMenuItemActive, mapMenuItem } from "./MenuUtils";
import SideMenuFooterItems from "./SideMenuFooterItems";
import MobileBottomMenu from "./MobileBottomMenu";
import Submenu from "./Submenu";
import ScrollContainer from "../../core/ui/atoms/ScrollContainer/ScrollContainer";
import { WidgetSlot } from "../../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../../core/ui/organisms/Widget/widgetSlotIds";

interface AbsoluteLayoutProps {
  isExpanded?: boolean;
  children: ReactNode[] | ReactNode;
}
export default function AbsoluteLayout(props: AbsoluteLayoutProps) {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  const sidebarRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch();

  const handleClick = () => {
    dispatch(showSideMenu(false));
  };

  useClickOutside(sidebarRef, handleClick);

  return (
    <>
      <aside
        ref={sidebarRef}
        className={`show-side-menu absolute ${props.isExpanded ? "show" : "hide"}`}
      >
        <div className={"desktop-side-menu absolute"}>{<AbsoluteSideMenu />}</div>
      </aside>
      <SiteHeader />
      {isMobile && <MobileBottomMenu />}
      {props.children}
    </>
  );
}

export const AbsoluteSideMenu = () => {
  const freshChatEnabled = useSelector((app: AppState) => app.settings.settings?.freshChatEnabled);
  const isLoggedIn = useSelector((app: AppState) => app.user.user?.loggedIn);
  const isExpanded = useSelector((app: AppState) => app.navigation.isSideMenuExpanded);
  const content = useSelector((app: AppState) => app.contentful.sideMenuContent);
  const country = useSelector((app: AppState) => app.user.user?.country);
  const ipCountry = useSelector((app: AppState) => app.settings.country);
  const footer = useSelector((app: AppState) => app.contentful.footer);
  const menuSettings = useSelector((app: AppState) => app.settings.settings?.menu?.settings);
  const location = useLocation();
  const dispatch = useDispatch();
  const isGlifeContext = useSelector(getIsGlifeContext);
  const isEmbeddedAppMode = useSelector(getAppMode) === AppMode.EMBEDDED;

  const closeSidebar = () => {
    dispatch(showSideMenu(!isExpanded));
  };
  const onClose = () => {
    dispatch(showSideMenu(!isExpanded));
  };
  let footerPages: Array<InfoPagePayload> = [];
  if (footer && footer.infoPagesHighlighted) {
    footerPages = footerPages.concat(footer.infoPagesHighlighted);
  }

  const locale = getContainer().getSettingsService().getActiveLocale().code;
  const menu = getContainer().getSettingsService().getMenu();
  const items = menu.items?.filter((m) => includeMenuItemForCountry(m, country, ipCountry));
  const footerItems = menu.footerItems?.filter((m) => includeMenuItemForCountry(m, country, ipCountry));

  const { onInstall, showGuide, setShowGuide } = useAppInstall();
  const footerTextId: string[] = [];
  const appModeLogo = getContainer().getSettingsService().getAppModeLogo();
  return (
    <ScrollContainer>
      <div className="original-sidemenu">
        <div
          className={"close-button"}
          onClick={() => dispatch(showSideMenu(false))}
        >
          <MenuCloseButton />
        </div>
        <div>
          <LanguageMenu inNavMenu={true} />
        </div>
        {!isLoggedIn && (
          <>
            <div className={"side-menu-content"}>
              {content && content.html && content.html.length > 0 && (
                <div
                  className={`side-menu-custom logged-out`}
                  dangerouslySetInnerHTML={{ __html: content.html }}
                ></div>
              )}
              {isGlifeContext && isEmbeddedAppMode && appModeLogo ? (
                <div
                  className={"image"}
                  style={{ backgroundImage: `url('${appModeLogo}')` }}
                ></div>
              ) : (
                content &&
                content.image && (
                  <div
                    className={"image"}
                    style={{ backgroundImage: `url('${contentfulImageUrl(content?.image)}')` }}
                  ></div>
                )
              )}
              <div className={"text"}>
                {content && content?.title && <div className={"title"}>{content.title}</div>}
                {content && content?.tagline && <div className={"tagline"}>{content.tagline}</div>}
              </div>
            </div>
            <SideMenuComponents
              position={menuSettings?.position}
              component={menuSettings?.menuComponents}
            />
          </>
        )}
        {isLoggedIn && (
          <SideMenuComponents
            position={menuSettings?.position}
            component={menuSettings?.menuComponents}
          />
        )}
        {isLoggedIn && content && content.html && content.html.length > 0 && (
          <div
            className={`side-menu-custom logged-in`}
            dangerouslySetInnerHTML={{ __html: content.html }}
          ></div>
        )}
        <div className="menu-items">
          {items &&
            items
              .map((rawMenuItem) => mapMenuItem(rawMenuItem, locale, location.pathname))
              .map((processedMenuItem) => {
                if (processedMenuItem) {
                  return (
                    <React.Fragment key={processedMenuItem.url || processedMenuItem.name}>
                      {processedMenuItem.external && !processedMenuItem.subMenu && (
                        <BrandA
                          className={"nav-link submenu-link"}
                          href={processedMenuItem.url}
                          target={processedMenuItem.target}
                          onClick={() => closeSidebar()}
                        >
                          {processedMenuItem.icon?.className && <i className={"" + processedMenuItem?.icon?.className}></i>}
                          {processedMenuItem.text}
                        </BrandA>
                      )}
                      {!processedMenuItem.external && !processedMenuItem.subMenu && (
                        <NavLink
                          className={"nav-link submenu-link expandable" + processedMenuItem.className}
                          to={processedMenuItem.url}
                          isActive={(match, location) => isCasinoMenuItemActive(match, location, processedMenuItem)}
                          activeClassName={"active"}
                          onClick={() => closeSidebar()}
                        >
                          {processedMenuItem.icon?.className && <i className={"" + processedMenuItem.icon.className}></i>}
                          {processedMenuItem.text}
                        </NavLink>
                      )}
                      {processedMenuItem.subMenu && (
                        <Submenu
                          menuItem={processedMenuItem}
                          close={onClose}
                        />
                      )}
                    </React.Fragment>
                  );
                }
              })}
        </div>
        <WidgetSlot slotId={WIDGET_SLOT_IDS.SIDE_MENU} />
        <div className={"footer-items"}>
          {footerPages &&
            footerPages
              .filter((i) => !!i)
              .map((i) => {
                return (
                  <NavLink
                    key={i?.id ?? i?.nameId}
                    className={"nav-link"}
                    to={"/info/" + (i?.id ?? i?.nameId)}
                    onClick={() => onClose()}
                  >
                    {i?.id ?? i?.nameId}
                  </NavLink>
                );
              })}
          {footer?.dynamicContent?.map((d: BaseContent & { styledTextList?: StyledTextList[] }, dIdx: number) => {
            return d.styledTextList?.map((s: StyledTextList, sIdx: number) => {
              return s.styledTexts?.map((t: StyledText, tIdx: number) => {
                if (t.showSideMenu && t._id && footerTextId.indexOf(t._id) < 0) {
                  footerTextId.push(t._id);
                  return (
                    <NavLink
                      key={`${dIdx}-${sIdx}-${tIdx}-${t._id}`}
                      className={`nav-link ${t.cssClassName ? t.cssClassName : ""}`}
                      to={`${t.textLink ? t.textLink : "/"}`}
                      onClick={() => onClose()}
                    >
                      <StyledTextComponent
                        st={t}
                        loggedIn={isLoggedIn}
                        isSideMenu={true}
                      />
                    </NavLink>
                  );
                }
                return null;
              });
            });
          })}
          <SideMenuFooterItems
            footerItems={footerItems ?? []}
            locale={locale}
            onInstall={onInstall}
            onItemSelected={() => dispatch(showSideMenu(false))}
          />
          {freshChatEnabled && (
            <a
              href="#"
              className={"nav-link"}
              onClick={() => {
                openFreshChat();
                dispatch(showSideMenu(false));
              }}
            >
              {t("navmenu.support")}
            </a>
          )}
          <div className={"app-install-container"}>
            <div className={"app-install-container"}>
              <AppInstallComponent />
            </div>
          </div>
        </div>
      </div>
      {showGuide && <AppInstallPopUp close={() => setShowGuide(false)} />}
    </ScrollContainer>
  );
};
