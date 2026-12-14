import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { RouteComponentProps } from "react-router";
import { fetchInfoPage } from "../contenful/ContentfulActions";
import { InfoPage } from "../contenful/types";
import Page from "../layout/Page";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import { Spinner } from "../ui/Spinner";
import "./styles/InfoPageView.scss";
import { getContainer } from "../ioc/IOCSetup";
import { t } from "../i18n";
import MetaHelmet from "../utils/MetaHelmet";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import { getLoggedIn } from "../selectors/user-selectors";
import { formatUrl } from "../utils/UrlUtils";
import { documentToReactComponentsLocal, richTextOptions } from "../utils/RichTextUtils";

interface InfoPageComponentProps {
  infoPage?: InfoPage;
  loggedIn?: boolean;
}

export function InfoPageComponent(props: InfoPageComponentProps) {
  const infoPageId = props.infoPage?._id || props.infoPage?.id;

  let seoTitle = "";
  let seoDescription = "";
  let seoImageURL = "";
  if (props.infoPage && props.infoPage.seo) {
    seoTitle = props.infoPage.seo.title || "";
    seoDescription = props.infoPage.seo.description || "";
    seoImageURL = formatUrl(props.infoPage.seo.image?.fields.file.url) || "";
  }

  const locale = getContainer().getSettingsService().getActiveLocale().code;

  return (
    <Root className={props.infoPage?.containerCss}>
      <MetaHelmet
        title={seoTitle}
        description={seoDescription}
        ogTitle={seoTitle}
        ogDescription={seoDescription}
        ogImage={seoImageURL}
        lang={locale}
      />
      <Page>
        <div className={`infoPageView ${infoPageId}`}>
          <div className="infoPage-container-outer">
            <div className={`infoPage-container`}>{props.infoPage && documentToReactComponentsLocal(props.infoPage.body, richTextOptions)}</div>
            <div className={`infoAccordion`}>
              <DynamicContentView
                key={infoPageId}
                dynamicContent={props.infoPage?.dynamicContent}
                infoPageId={props.infoPage?.id}
                loggedIn={props.loggedIn}
              />
            </div>
          </div>
        </div>
      </Page>
    </Root>
  );
}

interface InfoPageState {
  entries?: InfoPage[];
  loading: boolean;
}

type InfoPageViewProps = RouteComponentProps<{ page?: string }>;
export default function InfoPageView(props: InfoPageViewProps) {
  const [state, setState] = useState<InfoPageState>({ loading: true });
  const lng = getContainer().getSettingsService().getActiveLocale().code;
  const settings = useSelector((state: AppState) => state.settings.settings);
  const loggedIn = useSelector((state: AppState) => getLoggedIn(state));

  const handleScrollToHash = useCallback((hash: string) => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }

    const yOffset = -70;
    const element = document.querySelector(hash);

    if (element) {
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "auto" });
    }
  }, []);

  const loadContent = useCallback((page: string, language: string, history: InfoPageViewProps["history"], isCurrent: () => boolean): void => {
    setState((prev) => ({ ...prev, loading: true }));

    fetchInfoPage(page, language)
      .then((entries: InfoPage[]) => {
        if (!isCurrent()) {
          return;
        }
        setState({ entries, loading: false });
        if (entries.length === 0) {
          history.push("/404");
        }
      })
      .catch(() => {
        if (isCurrent()) {
          history.push("/404");
        }
      });
  }, []);

  // A response for a page or language the player has already left can arrive after the current
  // one, so it is dropped rather than replacing the page now shown.
  useEffect(() => {
    const page = props.match.params.page;
    if (!page) {
      return;
    }
    let current = true;
    loadContent(page, lng, props.history, () => current);
    return () => {
      current = false;
    };
  }, [props.match.params.page, lng, props.history, loadContent]);

  // Handle scrolling when entries change or hash changes
  useEffect(() => {
    if (!state.loading && state.entries) {
      handleScrollToHash(props.location.hash);
    }
    // handleScrollToHash is stable due to useCallback
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.entries, state.loading, props.location.hash]);

  const params = props.match.params;
  const subtitleFromParams = params.page && params.page.charAt(0).toUpperCase() + params.page.slice(1).toLowerCase();
  const title: string = (settings && settings.title) || "";
  const subtitle: string = subtitleFromParams || t("meta.infoPages.title") || "";
  const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
  const description: string = t("meta.infoPages.description") || "";
  const keywords: string = t("meta.infoPages.keywords") || "";

  // The loading state renders the loaded page's own wrappers so their height floor is already in
  // place and the footer does not paint under a bare spinner, only to be pushed down when the
  // content lands.
  if (state.loading || !state.entries || state.entries.length === 0) {
    return (
      <div>
        <MetaHelmet
          title={fullTitle}
          description={description}
          keywords={keywords}
        />
        <Root>
          <Page>
            <div className="infoPageView">
              <Spinner />
            </div>
          </Page>
        </Root>
      </div>
    );
  }

  return (
    <div>
      <MetaHelmet
        title={fullTitle}
        description={description}
        keywords={keywords}
      />
      <InfoPageComponent
        key={props.match.params.page ?? "default"}
        infoPage={state.entries[0]}
        loggedIn={loggedIn}
      />
    </div>
  );
}
