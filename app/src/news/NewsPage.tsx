import { useEffect, useState } from "react";
import { Redirect, useHistory, useLocation } from "react-router-dom";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName, NewsPageBanner } from "../contenful/types";
import { t } from "../i18n";
import Page from "../layout/Page";
import Root from "../layout/Root";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import MetaHelmet from "../utils/MetaHelmet";
import "./styles/NewsPage.scss";
import Markdown from "react-markdown";
import ReactPaginate from "react-paginate";
import { ArticleCard } from "./ArticleCard";
import { articleKey, NEWS_PATH } from "./newsRepository";
import { NewsSearchForm } from "./NewsSearchForm";
import { NewsUnavailableMeta } from "./NewsUnavailableMeta";
import { useActiveLocale, useNewsPage } from "./useNews";

const BANNER_FETCH_LIMIT = 250;
const POSITIVE_INTEGER = /^[1-9]\d*$/;

interface RequestedPage {
  page: number;
  /** False when the query does not address the page by its canonical URL and must be redirected. */
  isCanonical: boolean;
}

/** The list page addressed by the `page` query value; anything but a whole number above zero means page 1. */
const parsePage = (search: string): RequestedPage => {
  const value = new URLSearchParams(search).get("page");
  if (value === null) {
    return { page: 1, isCanonical: true };
  }
  const page = POSITIVE_INTEGER.test(value) ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(page) || page === 1) {
    return { page: 1, isCanonical: false };
  }
  return { page, isCanonical: true };
};

interface RequestedSearch {
  /** The trimmed term, or undefined when there is no search so the plain list is shown. */
  searchTerm?: string;
  /** False when a blank or padded term in the URL must be redirected to its trimmed form. */
  isCanonical: boolean;
}

/** The search addressed by the `q` query value. */
const parseSearch = (search: string): RequestedSearch => {
  const value = new URLSearchParams(search).get("q");
  const searchTerm = value?.trim() || undefined;
  return { searchTerm, isCanonical: value === null || value === searchTerm };
};

/** Page 1 has a single canonical URL without a page query, so it is never addressed as `?page=1`. */
const pageLocation = (page: number, searchTerm?: string): { pathname: string; search: string } => {
  const query = new URLSearchParams();
  if (searchTerm) {
    query.set("q", searchTerm);
  }
  if (page > 1) {
    query.set("page", String(page));
  }
  const queryString = query.toString();
  return { pathname: NEWS_PATH, search: queryString ? `?${queryString}` : "" };
};

const pageUrl = (page: number, searchTerm?: string): string => {
  const { pathname, search } = pageLocation(page, searchTerm);
  return pathname + search;
};

// The banner is fetched as a list, so the store holds an array despite the single-entry type.
const firstBanner = (banner?: NewsPageBanner | NewsPageBanner[]): NewsPageBanner | undefined => (Array.isArray(banner) ? banner[0] : banner);

/** The paginated news list; the current page lives in the `?page=` query so every page has its own URL. */
export function NewsPage(): JSX.Element {
  const location = useLocation();
  const history = useHistory();
  const dispatch = useAppDispatch();
  const title = useAppSelector((state) => state.settings.settings?.title) || " ";
  const newsBannerContent = firstBanner(useAppSelector((state) => state.contentful.newsPageBanner));

  const { page, isCanonical: isCanonicalPage } = parsePage(location.search);
  const { searchTerm, isCanonical: isCanonicalSearch } = parseSearch(location.search);
  const { status, articles, pageCount } = useNewsPage(page, searchTerm);

  // Kept while the next page loads so the paginator does not collapse between pages.
  const [knownPageCount, setKnownPageCount] = useState(0);
  if (status !== "loading" && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
  }

  const localeCode = useActiveLocale();

  useEffect(() => {
    dispatch(fetchAndParseContent(ContentModelName.NEWS_PAGE_BANNER, localeCode, true, undefined, undefined, BANNER_FETCH_LIMIT));
  }, [dispatch, localeCode]);

  useEffect(() => {
    window.scroll({ top: 0, left: 0, behavior: "smooth" });
  }, [page, searchTerm]);

  if (!isCanonicalPage || !isCanonicalSearch) {
    return <Redirect to={pageUrl(isCanonicalPage ? page : 1, searchTerm)} />;
  }
  if (status === "notFound") {
    return <Redirect to={pageUrl(Math.max(pageCount, 1), searchTerm)} />;
  }

  const subtitle: string = t("meta.news.title") || "";
  const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : " "}`;
  const description: string = t("meta.news.description") || "";
  const keywords: string = t("meta.news.keywords") || "";
  const bannerImageUrl = newsBannerContent?.background?.fields?.file?.url;

  const buildPageHref = (targetPage: number): string =>
    history.createHref(pageLocation(Math.min(Math.max(targetPage, 1), Math.max(knownPageCount, 1)), searchTerm));

  const handlePageChange = ({ selected }: { selected: number }): void => {
    history.push(pageUrl(selected + 1, searchTerm));
  };

  const handleSearch = (term: string): void => {
    history.push(pageUrl(1, term));
  };

  const hasNoSearchResults = searchTerm !== undefined && status === "ready" && articles.length === 0;
  // Shown while the list loads so operators with articles see no layout shift in the banner;
  // only an unfiltered list that turns out empty proves there is nothing to search.
  const hasNoArticles = searchTerm === undefined && status === "ready" && pageCount === 0;

  return (
    <Root className="news">
      <MetaHelmet
        title={fullTitle}
        description={description}
        keywords={keywords}
        ready={status !== "loading"}
      />
      {status === "error" && <NewsUnavailableMeta />}
      <Page>
        <div className={"news-container"}>
          <div className={"news-banner"}>
            <div className={"banner-container"}>
              <div className={"banner-text-content"}>
                <div className={"container"}>
                  {newsBannerContent?.title && <Markdown className={"banner-title"}>{newsBannerContent.title}</Markdown>}
                  {!hasNoArticles && (
                    <NewsSearchForm
                      key={searchTerm ?? ""}
                      initialTerm={searchTerm ?? ""}
                      onSearch={handleSearch}
                    />
                  )}
                </div>
              </div>

              {bannerImageUrl && (
                <div
                  className={"banner-background"}
                  style={{ backgroundImage: `url('${bannerImageUrl}')` }}
                ></div>
              )}
            </div>
          </div>

          <div className={"news-content-wrapper"}>
            <div className={"container"}>
              {/* Kept mounted, and outside the card grid, so screen readers announce the message when it is filled in. */}
              <div role="status">
                {hasNoSearchResults && (
                  <p
                    className={"news-list-message"}
                    data-testid="news-search-empty"
                  >
                    {t("meta.news.search.no-results", { term: searchTerm, interpolation: { escapeValue: false } }, 'No news articles match "{{term}}".')}
                  </p>
                )}
                {status === "error" && (
                  <p
                    className={"news-list-message"}
                    data-testid="news-load-error"
                  >
                    {t("meta.news.load-error", undefined, "News could not be loaded. Please try again later.")}
                  </p>
                )}
              </div>
              <div className={"row"}>
                <div className={"col-md-12 articles_container"}>
                  {articles.map((item) => (
                    <ArticleCard
                      key={articleKey(item)}
                      article={item}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div
            className="news-paginate-wrapper"
            data-testid="news-pagination"
          >
            <div className="container">
              {knownPageCount > 0 && (
                <ReactPaginate
                  previousLabel={"<<"}
                  nextLabel={">>"}
                  pageCount={knownPageCount}
                  forcePage={page <= knownPageCount ? page - 1 : undefined}
                  breakLabel={"..."}
                  breakClassName={"break-me"}
                  marginPagesDisplayed={2}
                  pageRangeDisplayed={2}
                  containerClassName={"pagination"}
                  activeClassName={"active"}
                  hrefBuilder={buildPageHref}
                  hrefAllControls
                  onPageChange={handlePageChange}
                />
              )}
            </div>
          </div>
        </div>
      </Page>
    </Root>
  );
}

export default NewsPage;
