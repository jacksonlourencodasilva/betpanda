import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Route, Switch, useLocation } from "react-router-dom";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { SportsbookProvider } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import Root from "../layout/Root";
import { AppState, useAppSelector } from "../RootReducer";
import { isEmpty } from "../user/ui/utils";
import MetaHelmet from "../utils/MetaHelmet";
import { getSEOData, renderSportsComponent } from "./Sportsbook";
import SportsbookLobbyContent from "./SportsbookLobbyContent";

export default function SportsbooksProvider() {
  const location = useLocation();
  const settings = useAppSelector((app: AppState) => app.settings.settings);
  const [provider, setProvider] = useState<SportsbookProvider | undefined>(undefined);
  const sportPageContent = useAppSelector((app: AppState) => app.contentful.sportsPage);
  const userLoaded = useAppSelector((app: AppState) => app.user.userInfoLoaded);
  const loggedIn = useAppSelector((app: AppState) => app.user.user?.loggedIn);
  const [freshChatLoaded, setfreshChatLoaded] = useState<boolean>(false);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!sportPageContent) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.SPORTSPAGE, getContainer().getSettingsService().getActiveLocale().code) as any);
    }
  }, [dispatch, sportPageContent]);

  useEffect(() => {
    if (settings && settings.sportsbookConfig && settings.sportsbookConfig.enabledConfig) {
      settings.sportsbookConfig.providers?.forEach((c) => {
        if (location.pathname.includes(c.pathname ?? "")) {
          setProvider(c.provider);
        }
      });
    }

    return () => {
      setProvider(undefined);
    };
  }, [location.pathname, settings]);

  useEffect(() => {
    const fcWidget = window.fcWidget;
    if (fcWidget && fcWidget.isLoaded() && !freshChatLoaded) {
      if (fcWidget) {
        if (provider === SportsbookProvider.ULTRAPLAY) {
          fcWidget.setConfig({ headerProperty: { direction: "ltr" } });
        }
      }
      setfreshChatLoaded(true);
    }

    return () => {
      if (fcWidget) {
        fcWidget.setConfig({ headerProperty: { direction: "rtl" } });
      }
      setfreshChatLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { seoTitle, title, seoDescription, description, keywords, seoImageURL, locale } = getSEOData(settings, sportPageContent);
  return (
    <Root>
      <Switch>
        <Route path="/sportsbook/:provider">
          <MetaHelmet
            title={!isEmpty(seoTitle) ? seoTitle : title}
            description={!isEmpty(seoDescription) ? seoDescription : description}
            keywords={keywords}
            ogTitle={seoTitle}
            ogDescription={seoDescription}
            ogImage={seoImageURL}
            lang={locale}
          />
        </Route>
      </Switch>
      {/* loggedIn is undefined until the user loads, so login-hidden blocks would flash above the sportsbook. */}
      {userLoaded && sportPageContent?.lobbyContent?.length ? (
        <SportsbookLobbyContent
          content={sportPageContent.lobbyContent}
          loggedIn={loggedIn}
        />
      ) : null}
      {renderSportsComponent(provider, location, userLoaded)}
    </Root>
  );
}
