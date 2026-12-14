import * as React from "react";
import { Helmet } from "react-helmet";
import { useLocation } from "react-router";
import { Route, Switch } from "react-router-dom";
import { getContainer } from "../ioc/IOCSetup";

export interface HeaderContributorProps {
  canonicalBaseUrl: string;
  locale?: string;
  /** Route patterns whose page emits its own canonical, or must have none; matched exactly, as the app's routes are. */
  ownCanonicalPaths: string[];
}

export const HeaderContributor = (props: HeaderContributorProps) => {
  const location = useLocation();
  const { pathname } = location;
  const settingsService = getContainer().getSettingsService();
  const alternateLang = settingsService
    .getLocalesData()
    .map(({ code }) => code)
    .filter((code) => code !== props.locale);

  return (
    <>
      <Switch>
        {/* A page may carry only one canonical, so routes that emit their own get none from here. */}
        <Route
          exact
          path={props.ownCanonicalPaths}
        ></Route>
        <Route path={"/"}>
          <Helmet>
            <link
              rel={"canonical"}
              href={props.canonicalBaseUrl + (props.locale ? `/${props.locale}` : "") + (pathname ? pathname : "")}
            />
            {alternateLang.map((lang) => (
              <link
                key={`HeaderContributor-${lang}`}
                rel={"alternate"}
                href={props.canonicalBaseUrl + `/${lang}` + (pathname ? pathname : "")}
                hrefLang={lang}
              />
            ))}
            <link
              rel={"alternate"}
              href={props.canonicalBaseUrl + (pathname ? pathname : "")}
              hrefLang="x-default"
            />
          </Helmet>
        </Route>
      </Switch>
    </>
  );
};
