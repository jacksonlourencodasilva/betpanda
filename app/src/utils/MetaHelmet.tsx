import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Helmet } from "react-helmet";
import { useSelector } from "react-redux";
import { CanonicalLinksType } from "./canonicalLinks";
import { getContainer } from "../ioc/IOCSetup";
import { getIsGlifeContext } from "../selectors/settings-selectors";
import { getAppMode } from "../selectors/user-selectors";
import { signalPrerenderReady } from "./prerenderReady";

interface MetaHelmetProps {
  title: string;
  description?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  lang?: string;
  /**
   * False while the view is still waiting for the data its head depends on, so the crawler
   * snapshot is not released with placeholder metadata. Defaults to true.
   */
  ready?: boolean;
  /** The page's canonical and hreflang alternates, committed with the title so the snapshot never lacks them. */
  links?: CanonicalLinksType;
}

interface HelmetLinkTagType {
  rel?: string;
  href?: string;
}

interface HelmetClientStateType {
  title?: unknown;
  linkTags?: HelmetLinkTagType[];
}

const committedCanonical = (linkTags?: HelmetLinkTagType[]): string | undefined => linkTags?.find((tag) => tag.rel === "canonical")?.href;

const MetaHelmet: React.FC<MetaHelmetProps> = ({ title, description, keywords, ogTitle, ogDescription, ogImage, lang = "en", ready = true, links }) => {
  const isGlifeContext = useSelector(getIsGlifeContext);
  const isEmbeddedAppMode = useSelector(getAppMode) === "EMBEDDED";
  const appModeTitle = getContainer().getSettingsService().getAppModeTitle();
  const resolvedTitle = isGlifeContext && isEmbeddedAppMode ? appModeTitle : title;
  const canonical = links?.canonical;
  const committedTitleRef = useRef<unknown>(undefined);
  const committedCanonicalRef = useRef<string | undefined>(undefined);
  const readyRef = useRef(ready);
  const resolvedTitleRef = useRef(resolvedTitle);
  const canonicalRef = useRef(canonical);

  // Layout phase, so the values are current before react-helmet's deferred commit reads them.
  useLayoutEffect(() => {
    readyRef.current = ready;
    resolvedTitleRef.current = resolvedTitle;
    canonicalRef.current = canonical;
  }, [ready, resolvedTitle, canonical]);

  // Fires after react-helmet commits the head to the DOM (inside its own rAF), so the
  // per-page title/description are actually present before the crawler snapshot is released
  // — a passive effect would run a frame earlier, before the commit. Readiness is signaled only
  // once the view says its data is in (ready) and the committed title is the resolved one, so the
  // snapshot never carries the boot placeholder or a title from before the data arrived. The same
  // holds for the canonical: an override can arrive after the title, so it must be committed too.
  // Kept stable: react-helmet re-commits whenever its props change, a new callback included.
  const onHeadApplied = useCallback((newState: HelmetClientStateType): void => {
    committedTitleRef.current = newState.title;
    committedCanonicalRef.current = committedCanonical(newState.linkTags);
    const canonicalCommitted = canonicalRef.current === undefined || committedCanonicalRef.current === canonicalRef.current;
    if (readyRef.current && resolvedTitleRef.current && newState.title === resolvedTitleRef.current && canonicalCommitted) {
      signalPrerenderReady();
    }
  }, []);

  // When ready turns true with a head that is already committed, react-helmet has nothing new to
  // write and need not call onHeadApplied again. The check is deferred one frame so it runs after
  // any commit react-helmet scheduled in the same render, never before it.
  useEffect(() => {
    if (!ready || !resolvedTitle) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      const canonicalCommitted = canonical === undefined || committedCanonicalRef.current === canonical;
      if (committedTitleRef.current === resolvedTitle && canonicalCommitted) {
        signalPrerenderReady();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready, resolvedTitle, canonical]);

  return (
    <Helmet onChangeClientState={onHeadApplied}>
      <meta charSet="utf-8" />
      <title lang={lang}>{resolvedTitle}</title>
      <meta
        property="og:type"
        content="website"
      />
      <meta
        property="og:url"
        content={window.location.toString()}
      />
      <meta
        property="twitter:url"
        content={window.location.toString()}
      />
      {description && (
        <meta
          name="description"
          content={description}
          lang={lang}
        />
      )}
      {keywords && (
        <meta
          name="keywords"
          content={keywords}
          lang={lang}
        />
      )}
      {ogTitle && (
        <meta
          property="og:title"
          content={ogTitle}
        />
      )}
      {ogDescription && (
        <meta
          property="og:description"
          content={ogDescription}
        />
      )}
      {ogImage && (
        <meta
          property="og:image"
          content={ogImage}
        />
      )}
      {ogTitle && (
        <meta
          property="twitter:title"
          content={ogTitle}
        />
      )}
      {ogDescription && (
        <meta
          property="twitter:description"
          content={ogDescription}
        />
      )}
      {ogImage && (
        <meta
          property="twitter:image"
          content={ogImage}
        />
      )}
      <meta
        property="twitter:card"
        content={ogImage ? "summary_large_image" : "summary"}
      />
      {links && (
        <link
          rel="canonical"
          href={links.canonical}
        />
      )}
      {links?.alternates.map((alternate) => (
        <link
          key={alternate.hrefLang}
          rel="alternate"
          hrefLang={alternate.hrefLang}
          href={alternate.href}
        />
      ))}
    </Helmet>
  );
};

export default MetaHelmet;
