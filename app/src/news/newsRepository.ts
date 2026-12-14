import { NewsArticle } from "../contenful/types";

/** The news list route; article routes live below it at `/news/{slug}`. */
export const NEWS_PATH = "/news";
export const NEWS_PAGE_SIZE = 8;
export const NEWS_NEIGHBOUR_COUNT = 3;

/** A news article as served by the repository; Strapi entries also carry their numeric `id`. */
export interface NewsArticleRecord extends NewsArticle {
  id?: number;
  _id?: string;
}

export interface NewsPageResult {
  articles: NewsArticleRecord[];
  pageCount: number;
}

/** Up to NEWS_NEIGHBOUR_COUNT articles on each side of an article, both lists newest first. */
export interface NewsNeighbours {
  older: NewsArticleRecord[];
  newer: NewsArticleRecord[];
}

export interface NewsRepository {
  /** One list page; with a search term, only articles whose header contains it, ignoring case. */
  fetchPage(locale: string, page: number, searchTerm?: string): Promise<NewsPageResult>;
  findBySlug(locale: string, urlSlug: string): Promise<NewsArticleRecord | undefined>;
  fetchNeighbours(locale: string, article: NewsArticleRecord): Promise<NewsNeighbours>;
}

/** Identifies an article across list keys and requests; Contentful entries without an id fall back to the slug. */
export const articleKey = (article: NewsArticleRecord): string | undefined => article._id ?? article.slug;

/** The URL form of a stored slug: trimmed, lowercase, spaces replaced by hyphens. */
export const toArticleSlug = (slug?: string): string | undefined => slug && slug.trim().toLowerCase().replace(/ /g, "-");

/** Identifies one list page; the page number is last and numeric, so a term containing ":" cannot collide with another key. */
export const newsPageKey = (locale: string, page: number, searchTerm?: string): string => `${locale}:${searchTerm ?? ""}:${page}`;
