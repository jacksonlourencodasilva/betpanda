import clsx from "clsx";
import { Route, Switch } from "react-router-dom";
import MobileLoggedIn from "../../layout/MobileLoggedin";
import { useAppSelector } from "../../RootReducer";
import { BrandLogo } from "./BrandLogo";
import { HeaderAuthSlot } from "./header/HeaderAuthSlot";
import { resolveHeaderAuthState } from "./header/headerAuthState";
import { useGlobalUnavailable, useHeaderContent } from "./header/useHeaderContent";
import { HEADER_SCROLLED_THRESHOLD_PX, useScrolledPast } from "./header/useScrolledPast";
import { MobileLoggedOutActions } from "./mobile-header/MobileLoggedOutActions";
import { MobileLogo } from "./mobile-header/MobileLogo";

import "./styles/NavMenu.scss";

/**
 * Mobile site header. Operator skins and e2e selectors target its ids, classes, nesting and order,
 * so the rendered markup must stay stable.
 */
export default function MobileHeader(): JSX.Element {
  const loggedIn = useAppSelector((state) => state.user.user?.loggedIn);
  const global = useAppSelector((state) => state.contentful.global);
  const isLandingPage = useAppSelector((state) => state.navigation.isLandingPage);

  useHeaderContent();
  const globalUnavailable = useGlobalUnavailable();
  const [scrolled, headerRef] = useScrolledPast<HTMLElement>(HEADER_SCROLLED_THRESHOLD_PX);

  const authState = resolveHeaderAuthState(loggedIn, !!global || globalUnavailable);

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
        path="/app"
      ></Route>
      <Route
        exact
        path={"/blocked/:country"}
      ></Route>
      <Route
        exact
        path="/casino/search"
      ></Route>
      <Route path="/">
        <header
          ref={headerRef}
          id="mainNav"
          data-testid="mobile-header"
          style={authState.headerPending ? { visibility: "hidden" } : undefined}
          className={clsx("main-menu-container header mobile", {
            scrolled,
            "logged-in": authState.knownLoggedIn,
            "landing-page": isLandingPage,
          })}
        >
          <div className="headerWrapper">
            <HeaderAuthSlot
              authState={authState}
              pending={
                <div className={"header-container"}>
                  <div className={"headerMiddle"}>{global && <BrandLogo global={global} />}</div>
                </div>
              }
              loggedOut={
                <div className={"header-container"}>
                  <div className={"headerMiddle"}>
                    <MobileLogo global={global} />
                  </div>
                  <div className={"headerRight"}>
                    <MobileLoggedOutActions />
                  </div>
                </div>
              }
              loggedIn={
                <div className={"header-container"}>
                  <div className={"head headerLeft"}>
                    <MobileLogo global={global} />
                  </div>
                  <div className={"head headerMiddle"}></div>
                  <div className="head headerRight">
                    <MobileLoggedIn />
                  </div>
                </div>
              }
            />
          </div>
        </header>
      </Route>
    </Switch>
  );
}
