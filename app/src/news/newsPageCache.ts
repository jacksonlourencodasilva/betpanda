import { newsPageKey, NewsPageResult, NewsRepository } from "./newsRepository";

const PAGE_CACHE_SIZE = 10;

/**
 * Keeps the most recent list-page promises so a page prefetched in the background is served
 * without a second request. Entries for another locale are dropped as soon as the locale changes,
 * and a failed request is evicted so the next visit retries.
 */
export const withPageCache = (repository: NewsRepository, maximumEntries = PAGE_CACHE_SIZE): NewsRepository => {
  const pages = new Map<string, Promise<NewsPageResult>>();
  let cachedLocale: string | undefined;

  return {
    ...repository,
    fetchPage(locale, page, searchTerm) {
      if (locale !== cachedLocale) {
        pages.clear();
        cachedLocale = locale;
      }
      const key = newsPageKey(locale, page, searchTerm);
      const cached = pages.get(key);
      if (cached) {
        return cached;
      }
      const result = repository.fetchPage(locale, page, searchTerm);
      pages.set(key, result);
      result.catch(() => {
        if (pages.get(key) === result) {
          pages.delete(key);
        }
      });
      if (pages.size > maximumEntries) {
        const oldestKey = pages.keys().next().value;
        if (oldestKey !== undefined) {
          pages.delete(oldestKey);
        }
      }
      return result;
    },
  };
};
