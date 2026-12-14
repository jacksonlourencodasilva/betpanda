import React, { useEffect } from "react";
import { ContentModelName } from "../contenful/types";

import { Helmet } from "react-helmet";
import { useDispatch } from "react-redux";
import { ContentfulActionTypes, fetchAndParseContent, fetchAndParseContentByMode } from "../contenful/ContentfulActions";
import { readCmsCache } from "../contenful/ContentfulCache";
import { addRumSessionAttributes } from "../core/monitoring/CloudWatchRum";
import { t } from "../i18n";
import "./styles/LandingPage.scss";
import { ContentStatus } from "../contenful/ContentfulReducer";
import { AppMode } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { isLandingPage } from "../navigation/NavigationActions";
import { useAppSelector } from "../RootReducer";
import { getStatusForContent } from "../selectors/content-selectors";
import { getSettings } from "../selectors/settings-selectors";
import { getLoggedIn } from "../selectors/user-selectors";
import { fetchSettings } from "../settings/SettingsActions";
import MetaHelmet from "../utils/MetaHelmet";
import { formatUrl } from "../utils/UrlUtils";
import LandingPageComponent from "./LandingPageComponent";
import { DefaultPageLoader } from "../DefaultPageLoader";

export const LandingPage = () => {
  const landingPageStatus = useAppSelector((s) => getStatusForContent(s, ContentModelName.LANDINGPAGE));
  const onboardingPageStatus = useAppSelector((s) => getStatusForContent(s, ContentModelName.ONBOARDINGPAGE));
  const landingpage = useAppSelector((s) => s.contentful.landingpage);
  const locale = getContainer().getSettingsService().getActiveLocale().code;
  const loggedIn = useAppSelector((s) => getLoggedIn(s));
  const settings = useAppSelector((s) => getSettings(s));
  const appMode = useAppSelector((s) => s.user.appMode);
  const pathPush: string = appMode == AppMode.NONE ? "/playnow" : "/app";
  const title: string = (settings && settings.title) || "";
  const dispatch = useDispatch();
  const settingsService = getContainer().getSettingsService();
  const alternateLang = settingsService
    .getLocalesData()
    .map(({ code }) => code)
    .filter((code) => code !== locale);
  const subtitle: string = t("meta.landingpage.title") || "";
  const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
  const description: string = t("meta.landingpage.description") || "";
  const keywords: string = t("meta.landingpage.keywords") || "";
  const baserHref: string = (settings?.canonicalBaseUrl ? settings.canonicalBaseUrl : window.location.origin) + "/";
  const seo = {
    title: landingpage?.seo?.[0]?.title,
    description: landingpage?.seo?.[0]?.description,
    imageURL: formatUrl(landingpage?.seo?.[0]?.image?.fields.file.url),
  };

  useEffect(() => {
    dispatch(isLandingPage(true));

    if (landingPageStatus == ContentStatus.NONE && appMode) {
      const siteNameId = getContainer().getSettingsService().getSettingsData()?.siteNameId ?? "default";
      const cached = readCmsCache(ContentModelName.LANDINGPAGE, locale, appMode, siteNameId);
      // Tag the session so the cold-load LCP this visit produces can be segmented
      // by cache hit/miss in CloudWatch — the attribution that proves the cache moved LCP p75.
      addRumSessionAttributes({ landingPageCacheHit: cached != null });
      if (cached) {
        dispatch({ type: ContentfulActionTypes.HYDRATE_FROM_CACHE, contentModelName: ContentModelName.LANDINGPAGE, payload: cached });
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContentByMode(ContentModelName.LANDINGPAGE, appMode, locale) as any);
    }

    if (onboardingPageStatus == ContentStatus.NONE) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.ONBOARDINGPAGE, locale) as any);
    }
    if (!settings) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchSettings() as any);
    }
    return () => {
      dispatch(isLandingPage(false));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  return (
    <div
      style={{ overflowX: "hidden" }}
      className={loggedIn ? `landingPage logged-in` : `landingPage`}
    >
      <MetaHelmet
        title={fullTitle}
        description={description}
        keywords={keywords}
        ogTitle={seo.title}
        ogDescription={seo.description}
        ogImage={seo.imageURL}
        lang={locale}
      />
      <Helmet>
        <link
          href={baserHref + locale + "/"}
          rel="canonical"
        />
        {alternateLang.map((lang) => (
          <link
            key={`link-${lang}`}
            rel={"alternate"}
            href={baserHref + `${lang}/`}
            hrefLang={lang}
          />
        ))}
        <link
          rel={"alternate"}
          href={baserHref}
          hrefLang="x-default"
        />
      </Helmet>
      {/* Gate on presence of data, not status: once we have a payload (fresh OR a
          stale-while-revalidate hydrate) keep showing it. This keeps the cached
          content on screen even while revalidation flips the status through
          IN_PROGRESS, instead of bouncing back to the loader. */}
      {!landingpage ? (
        <DefaultPageLoader />
      ) : (
        <LandingPageComponent
          loggedIn={loggedIn}
          settings={settings}
          landingpage={landingpage}
          pathPush={pathPush}
        />
      )}
    </div>
  );
};

export default LandingPage;
