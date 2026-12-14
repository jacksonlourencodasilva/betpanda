import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useDispatch } from "react-redux";
import { useParams, useHistory } from "react-router-dom";
import { ContentModelName, LandingPagePayload } from "../contenful/types";
import { fetchAndParseContentByNameId, fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentStatus } from "../contenful/ContentfulReducer";
import { t } from "../i18n";
import { AppMode } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { isLandingPage } from "../navigation/NavigationActions";
import { useAppSelector } from "../RootReducer";
import { getStatusForContent } from "../selectors/content-selectors";
import { getSettings } from "../selectors/settings-selectors";
import { getLoggedIn } from "../selectors/user-selectors";
import { fetchSettings } from "../settings/SettingsActions";
import { Spinner } from "../ui/Spinner";
import MetaHelmet from "../utils/MetaHelmet";
import { formatUrl } from "../utils/UrlUtils";
import LandingPageComponent from "./LandingPageComponent";
import "./styles/LandingPage.scss";

/**
 * Route parameters for the dynamic landing page
 */
interface RouteParams {
  /** Unique identifier for the landing page */
  nameId: string;
}

/**
 * SEO metadata structure for the landing page
 */
interface SeoMetadata {
  title?: string;
  description?: string;
  imageURL?: string;
}

/**
 * DynamicLandingPage Component
 *
 * Renders a dynamic landing page based on the identifier from the URL.
 * Fetches content from Strapi CMS and handles SEO metadata, localization,
 * and user authentication state.
 *
 * @component
 * @returns The rendered landing page or loading spinner
 */
export function DynamicLandingPage() {
  const { nameId } = useParams<RouteParams>();
  const history = useHistory();
  const dispatch = useDispatch();

  // Local state management
  const [dynamicLandingPage, setDynamicLandingPage] = useState<LandingPagePayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Selectors and services
  const onboardingPageStatus = useAppSelector((state) => getStatusForContent(state, ContentModelName.ONBOARDINGPAGE));
  const loggedIn = useAppSelector(getLoggedIn);
  const settings = useAppSelector(getSettings);
  const appMode = useAppSelector((state) => state.user.appMode);

  const settingsService = getContainer().getSettingsService();
  const locale = settingsService.getActiveLocale().code;

  // Computed values
  const pathPush = appMode === AppMode.NONE ? "/playnow" : "/app";
  const title = settings?.title ?? "";
  const subtitle = t("meta.landingpage.title") ?? "";
  const fullTitle = `${title}${subtitle ? ` - ${subtitle}` : ""}`;
  const description = t("meta.landingpage.description") ?? "";
  const keywords = t("meta.landingpage.keywords") ?? "";
  const baseHref = `${settings?.canonicalBaseUrl ?? window.location.origin}/`;

  /**
   * Gets alternate language codes excluding the current locale
   */
  const alternateLang = settingsService
    .getLocalesData()
    .map(({ code }) => code)
    .filter((code) => code !== locale);

  /**
   * Extracts SEO metadata from the dynamic landing page data
   */
  const seo: SeoMetadata = {
    title: dynamicLandingPage?.seo?.[0]?.title,
    description: dynamicLandingPage?.seo?.[0]?.description,
    imageURL: formatUrl(dynamicLandingPage?.seo?.[0]?.image?.fields.file.url),
  };

  /**
   * Fetches the dynamic landing page content from Strapi.
   * Redirects to home page if the landing page is not found or an error occurs.
   *
   * @throws {Error} When fetching landing page content fails
   */
  const fetchDynamicLandingPage = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setHasError(false);

      const landingPages = await fetchAndParseContentByNameId<LandingPagePayload>(ContentModelName.LANDINGPAGE, nameId, locale);

      if (landingPages?.length > 0) {
        setDynamicLandingPage(landingPages[0]);
      } else {
        // No landing page found, redirect to home
        setHasError(true);
        history.push("/");
      }
    } catch (error) {
      setHasError(true);
      history.push("/");
      throw new Error(`Failed to fetch landing page with identifier: ${nameId}. ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetches onboarding page content if not already loaded
   */
  const fetchOnboardingPageIfNeeded = (): void => {
    if (onboardingPageStatus === ContentStatus.NONE) {
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      dispatch(fetchAndParseContent(ContentModelName.ONBOARDINGPAGE, locale) as any);
    }
  };

  /**
   * Fetches settings if not already loaded
   */
  const fetchSettingsIfNeeded = (): void => {
    if (!settings) {
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      dispatch(fetchSettings() as any);
    }
  };

  /**
   * Effect to initialize landing page and required data.
   * Sets landing page flag, fetches content, and cleans up on unmount.
   */
  useEffect(() => {
    dispatch(isLandingPage(true));

    if (nameId) {
      fetchDynamicLandingPage();
    }

    fetchOnboardingPageIfNeeded();
    fetchSettingsIfNeeded();

    // Cleanup: reset landing page flag when component unmounts
    return () => {
      dispatch(isLandingPage(false));
    };
    // Note: Dependencies intentionally limited to prevent unnecessary re-fetches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, nameId, locale]);

  // Reserve a viewport of in-flow height around the spinner so the sibling footer is not
  // painted high and then shoved down when the tall landing-page content arrives.
  // Show spinner while loading or if there's an error (before redirect)
  if (isLoading || hasError) {
    return (
      <div className="content-height-reserve">
        <Spinner />
      </div>
    );
  }

  // Ensure landing page data exists before rendering
  if (!dynamicLandingPage) {
    return (
      <div className="content-height-reserve">
        <Spinner />
      </div>
    );
  }

  const containerClassName = loggedIn ? "landingPage logged-in" : "landingPage";

  return (
    <div
      style={{ overflowX: "hidden" }}
      className={containerClassName}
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
        {/* Canonical URL for SEO */}
        <link
          href={`${baseHref}${locale}/landing-page/${nameId}`}
          rel="canonical"
        />

        {/* Alternate language links for SEO */}
        {alternateLang.map((lang) => (
          <link
            key={`link-${lang}`}
            rel="alternate"
            href={`${baseHref}${lang}/landing-page/${nameId}`}
            hrefLang={lang}
          />
        ))}

        {/* Default language fallback */}
        <link
          rel="alternate"
          href={`${baseHref}landing-page/${nameId}`}
          hrefLang="x-default"
        />
      </Helmet>

      <LandingPageComponent
        loggedIn={loggedIn}
        settings={settings}
        landingpage={dynamicLandingPage}
        pathPush={pathPush}
      />
    </div>
  );
}

// This default export is required for code splitting using React.lazy
export default DynamicLandingPage;
