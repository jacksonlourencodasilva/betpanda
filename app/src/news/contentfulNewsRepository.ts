import { EntryCollection } from "contentful";
import moment from "moment";
import ContentfulClientService from "../contenful/ContentfulClientService";
import { mapContentList } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { NEWS_NEIGHBOUR_COUNT, NEWS_PAGE_SIZE, NewsArticleRecord, NewsRepository, toArticleSlug } from "./newsRepository";

const CONTENTFUL_COLLECTION_LIMIT = 250;

// Ascending then reversed, rather than a descending sort: the stable sort keeps same-date articles in
// fetched order, so the reverse lists them in the opposite of that order.
const sortNewestFirst = (articles: NewsArticleRecord[]): NewsArticleRecord[] =>
  [...articles].sort((first, second) => moment(first.date).valueOf() - moment(second.date).valueOf()).reverse();

const filterByHeader = (articles: NewsArticleRecord[], searchTerm?: string): NewsArticleRecord[] => {
  if (!searchTerm) {
    return articles;
  }
  const lowerCaseTerm = searchTerm.toLowerCase();
  return articles.filter((article) => article.header?.toLowerCase().includes(lowerCaseTerm));
};

/** Loads the whole Contentful collection once per locale and serves every query from memory. */
export const createContentfulNewsRepository = (service: Pick<ContentfulClientService, "getEntries">): NewsRepository => {
  let collection: { locale: string; articles: Promise<NewsArticleRecord[]> } | undefined;

  const fetchCollection = async (locale: string): Promise<NewsArticleRecord[]> => {
    let entries: EntryCollection<unknown>;
    try {
      entries = await service.getEntries(ContentModelName.NEWSARTICLE, locale, undefined, CONTENTFUL_COLLECTION_LIMIT);
    } catch {
      entries = await service.getEntries(ContentModelName.NEWSARTICLE, undefined, undefined, CONTENTFUL_COLLECTION_LIMIT);
    }
    return sortNewestFirst(mapContentList(entries));
  };

  const loadArticles = (locale: string): Promise<NewsArticleRecord[]> => {
    if (collection?.locale !== locale) {
      const articles = fetchCollection(locale);
      const loaded = { locale, articles };
      collection = loaded;
      articles.catch(() => {
        if (collection === loaded) {
          collection = undefined;
        }
      });
    }
    return collection.articles;
  };

  return {
    async fetchPage(locale, page, searchTerm) {
      const articles = filterByHeader(await loadArticles(locale), searchTerm);
      const start = (page - 1) * NEWS_PAGE_SIZE;
      return {
        articles: articles.slice(start, start + NEWS_PAGE_SIZE),
        pageCount: Math.ceil(articles.length / NEWS_PAGE_SIZE),
      };
    },

    async findBySlug(locale, urlSlug) {
      const articles = await loadArticles(locale);
      return articles.find((article) => toArticleSlug(article.slug) === urlSlug);
    },

    async fetchNeighbours(locale, article) {
      const articles = await loadArticles(locale);
      const index = articles.findIndex((candidate) => (article._id ? candidate._id === article._id : candidate.slug === article.slug));
      if (index < 0) {
        return { older: [], newer: [] };
      }
      return {
        older: articles.slice(index + 1, index + 1 + NEWS_NEIGHBOUR_COUNT),
        newer: articles.slice(Math.max(0, index - NEWS_NEIGHBOUR_COUNT), index),
      };
    },
  };
};
