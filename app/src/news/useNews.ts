import { useEffect, useRef, useState } from "react";
import { getContainer } from "../ioc/IOCSetup";
import { createContentfulNewsRepository } from "./contentfulNewsRepository";
import { withPageCache } from "./newsPageCache";
import { articleKey, NewsArticleRecord, newsPageKey, NewsNeighbours, NewsPageResult, NewsRepository } from "./newsRepository";
import { createStrapiNewsRepository } from "./strapiNewsRepository";

export type NewsStatus = "loading" | "ready" | "notFound" | "error";

export interface NewsPageState extends NewsPageResult {
  status: NewsStatus;
}

export interface NewsArticleState {
  status: NewsStatus;
  article?: NewsArticleRecord;
}

export interface NewsNeighboursState extends NewsNeighbours {
  status: NewsStatus;
}

/** A settled result tagged with the request it answers, so a result for older parameters reads as loading. */
interface KeyedResult<T> {
  key: string;
  value: T;
}

const LOADING_PAGE: NewsPageState = { status: "loading", articles: [], pageCount: 0 };
const LOADING_ARTICLE: NewsArticleState = { status: "loading" };
const LOADING_NEIGHBOURS: NewsNeighboursState = { status: "loading", older: [], newer: [] };

let newsRepository: NewsRepository | undefined;

/** The repository for the configured CMS: Strapi when it has a base URL, Contentful otherwise. */
export const getNewsRepository = (): NewsRepository => {
  if (!newsRepository) {
    const container = getContainer();
    const strapiClient = container.getStrapiClient();
    const repository = strapiClient.isEnabled()
      ? createStrapiNewsRepository(strapiClient)
      : createContentfulNewsRepository(container.getContentfulClientService());
    newsRepository = withPageCache(repository);
  }
  return newsRepository;
};

// Switching language reloads the whole document, so reading the locale on every render is enough
// to key requests on it.
export const useActiveLocale = (): string => getContainer().getSettingsService().getActiveLocale().code;

/**
 * Runs `load` whenever `key` changes and ignores any response that arrives after the key moved on
 * or the component unmounted.
 */
const useKeyedRequest = <T>(key: string | undefined, load: () => Promise<T>, toError: () => T, loading: T): T => {
  const [result, setResult] = useState<KeyedResult<T>>();
  // Held in refs so the request re-runs only when `key` changes, while still calling the
  // callbacks from the render that produced that key.
  const loadRef = useRef(load);
  const toErrorRef = useRef(toError);
  loadRef.current = load;
  toErrorRef.current = toError;

  useEffect(() => {
    if (key === undefined) {
      return;
    }
    let ignore = false;
    loadRef.current().then(
      (value) => {
        if (!ignore) {
          setResult({ key, value });
        }
      },
      () => {
        if (!ignore) {
          setResult({ key, value: toErrorRef.current() });
        }
      },
    );
    return () => {
      ignore = true;
    };
  }, [key]);

  return result && result.key === key ? result.value : loading;
};

/**
 * One list page (1-based) in the active locale, narrowed to headers containing `searchTerm` when given.
 * Once a page is ready and is not the last, the next page is fetched in the background so moving to
 * it does not wait on a request.
 */
export const useNewsPage = (page: number, searchTerm?: string): NewsPageState => {
  const locale = useActiveLocale();
  const state = useKeyedRequest<NewsPageState>(
    newsPageKey(locale, page, searchTerm),
    async () => {
      const result = await getNewsRepository().fetchPage(locale, page, searchTerm);
      const isPastLastPage = page > 1 && page > result.pageCount;
      return { ...result, status: isPastLastPage ? "notFound" : "ready" };
    },
    () => ({ ...LOADING_PAGE, status: "error" }),
    LOADING_PAGE,
  );

  const hasNextPage = state.status === "ready" && page < state.pageCount;
  useEffect(() => {
    if (hasNextPage) {
      getNewsRepository()
        .fetchPage(locale, page + 1, searchTerm)
        .catch(() => undefined);
    }
  }, [hasNextPage, locale, page, searchTerm]);

  return state;
};

/** The article whose normalised slug equals the URL slug, or `notFound` when there is none. */
export const useNewsArticle = (urlSlug?: string): NewsArticleState => {
  const locale = useActiveLocale();
  return useKeyedRequest<NewsArticleState>(
    urlSlug === undefined ? undefined : `${locale}:${urlSlug}`,
    async () => {
      const article = urlSlug === undefined ? undefined : await getNewsRepository().findBySlug(locale, urlSlug);
      return article ? { status: "ready", article } : { status: "notFound" };
    },
    () => ({ status: "error" }),
    urlSlug === undefined ? { status: "notFound" } : LOADING_ARTICLE,
  );
};

/** Up to NEWS_NEIGHBOUR_COUNT older and newer articles around `article`, both lists newest first. */
export const useNewsNeighbours = (article?: NewsArticleRecord): NewsNeighboursState => {
  const locale = useActiveLocale();
  return useKeyedRequest<NewsNeighboursState>(
    article === undefined ? undefined : `${locale}:${articleKey(article)}`,
    async () => {
      const neighbours = article === undefined ? { older: [], newer: [] } : await getNewsRepository().fetchNeighbours(locale, article);
      return { ...neighbours, status: "ready" };
    },
    () => ({ ...LOADING_NEIGHBOURS, status: "error" }),
    LOADING_NEIGHBOURS,
  );
};
