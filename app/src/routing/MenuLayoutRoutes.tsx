import React from "react";
import { Route, RouteComponentProps, RouteProps, Switch } from "react-router-dom";
import Footer from "../footer/Footer";
import { SettingsWithSite } from "../settings/SettingsService";

export interface MenuLayoutRoute {
  path: string | string[];
  component: RouteProps["component"];
  // Present only for feature-gated routes. The path is still listed in the gate
  // unconditionally, so a disabled-feature URL enters MenusLayout and the inner
  // Switch renders nothing — rather than newly 404-ing.
  enabled?: (settings: SettingsWithSite | undefined) => boolean;
  // Absent means the shared layout renders the footer; only routes that must stay
  // footer-less opt out with `false`. The default is on so an operator-added route
  // inherits the footer without declaring anything.
  footer?: boolean;
}

export const isRouteFooterVisible = (route: MenuLayoutRoute): boolean => route.footer !== false;

interface Props {
  routes: MenuLayoutRoute[];
  settings: SettingsWithSite | undefined;
}

// Owns both the inner route match and the footer decision, so footer visibility is
// a property of the route table rather than something each page opts into.
const MenuLayoutRoutes = ({ routes, settings }: Props) => {
  return (
    <Switch>
      {routes
        .filter((route) => !route.enabled || route.enabled(settings))
        .map((route) => (
          <Route
            key={String(route.path)}
            exact
            path={route.path}
            render={(routeProps) => {
              // route.component is RouteProps["component"], a union that is awkward to
              // spread directly; narrowing to the router-props component shape lets the
              // alias forward routeProps (match/location/history) so param-reading pages
              // keep working.
              const RouteComponent = route.component as React.ComponentType<RouteComponentProps>;
              return (
                <>
                  {RouteComponent ? <RouteComponent {...routeProps} /> : null}
                  {isRouteFooterVisible(route) && <Footer />}
                </>
              );
            }}
          />
        ))}
    </Switch>
  );
};

export default MenuLayoutRoutes;
