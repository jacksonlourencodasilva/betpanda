import { mapStrapiAttributes } from "../contenful/ContentfulActions";
import StrapiClient, { StrapiCollectionResponse, StrapiEntry } from "../contenful/StrapiClient";
import { NEWS_NEIGHBOUR_COUNT, NEWS_PAGE_SIZE, NewsArticleRecord, NewsRepository, toArticleSlug } from "./newsRepository";

const STRAPI_NEWS_ARTICLES_PATH = "news-articles";
const NEWEST_FIRST_SORT: QueryParameter[] = [
  ["sort[0]", "date:desc"],
  ["sort[1]", "id:desc"],
];
const OLDEST_FIRST_SORT: QueryParameter[] = [
  ["sort[0]", "date:asc"],
  ["sort[1]", "id:asc"],
];
const LIST_FIELDS: QueryParameter[] = [
  ["fields[0]", "slug"],
  ["fields[1]", "header"],
  ["fields[2]", "date"],
  ["fields[3]", "cssClassName"],
  ["populate[image]", "*"],
];
// Strapi's global maxLimit; a slug's candidate set is far smaller in practice.
const SLUG_CANDIDATE_LIMIT = 100;
// Bounds the lookup when every URL token is common, so a slug cannot page through the whole collection.
const SLUG_CANDIDATE_MAX_PAGES = 10;

type QueryParameter = [string, string | number];

const buildQueryString = (parameters: QueryParameter[]): string => parameters.map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`).join("&");

const mapStrapiEntry = (entry: StrapiEntry): NewsArticleRecord => ({
  ...mapStrapiAttributes(entry.attributes),
  id: entry.id,
  _id: "strapi_" + entry.id,
});

const mapStrapiEntries = (response: StrapiCollectionResponse): NewsArticleRecord[] => (response.data ?? []).map(mapStrapiEntry);

/**
 * Strapi cannot match "spaces become hyphens", so a slug is resolved in two steps: every stored slug
 * whose normalised form equals the URL contains each URL token case-insensitively, which makes the
 * token query a superset of the match; the exact comparison then happens here.
 */
const slugCandidateQuery = (locale: string, urlSlug: string, page: number): string | undefined => {
  const tokens = urlSlug.split("-").filter((token) => token.length > 0);
  if (tokens.length === 0) {
    return undefined;
  }
  const tokenFilters: QueryParameter[] = tokens.map((token, index) => [`filters[$and][${index}][slug][$containsi]`, token]);
  return buildQueryString([
    ["locale", locale],
    ...tokenFilters,
    ["fields[0]", "slug"],
    ["fields[1]", "date"],
    ...NEWEST_FIRST_SORT,
    ["pagination[page]", page],
    ["pagination[pageSize]", SLUG_CANDIDATE_LIMIT],
  ]);
};

/** Articles strictly before (older) or after (newer) the given one in (date, id) order. */
const neighbourQuery = (locale: string, date: string, id: number, direction: "older" | "newer"): string => {
  const operator = direction === "older" ? "$lt" : "$gt";
  return buildQueryString([
    ["locale", locale],
    [`filters[$or][0][date][${operator}]`, date],
    ["filters[$or][1][$and][0][date][$eq]", date],
    [`filters[$or][1][$and][1][id][${operator}]`, id],
    ...LIST_FIELDS,
    ...(direction === "older" ? NEWEST_FIRST_SORT : OLDEST_FIRST_SORT),
    ["pagination[pageSize]", NEWS_NEIGHBOUR_COUNT],
  ]);
};

export const createStrapiNewsRepository = (client: Pick<StrapiClient, "fetchCollection">): NewsRepository => {
  const fetchArticles = (queryString: string): Promise<StrapiCollectionResponse> => client.fetchCollection(STRAPI_NEWS_ARTICLES_PATH, queryString);

  return {
    async fetchPage(locale, page, searchTerm) {
      const searchFilter: QueryParameter[] = searchTerm ? [["filters[header][$containsi]", searchTerm]] : [];
      const response = await fetchArticles(
        buildQueryString([
          ["locale", locale],
          ...searchFilter,
          ...LIST_FIELDS,
          ...NEWEST_FIRST_SORT,
          ["pagination[page]", page],
          ["pagination[pageSize]", NEWS_PAGE_SIZE],
        ]),
      );
      return {
        articles: mapStrapiEntries(response),
        pageCount: response.meta?.pagination?.pageCount ?? 0,
      };
    },

    async findBySlug(locale, urlSlug) {
      const findMatch = async (page: number): Promise<NewsArticleRecord | undefined> => {
        const candidateQuery = slugCandidateQuery(locale, urlSlug, page);
        if (!candidateQuery) {
          return undefined;
        }
        const response = await fetchArticles(candidateQuery);
        // Candidates are newest first, so a normalised slug shared by several articles resolves to the newest.
        const match = mapStrapiEntries(response).find((candidate) => toArticleSlug(candidate.slug) === urlSlug);
        const pageCount = response.meta?.pagination?.pageCount ?? 0;
        return match ?? (page < Math.min(pageCount, SLUG_CANDIDATE_MAX_PAGES) ? findMatch(page + 1) : undefined);
      };
      const match = await findMatch(1);
      if (!match || match.id === undefined) {
        return undefined;
      }
      const response = await fetchArticles(
        buildQueryString([
          ["locale", locale],
          ["filters[id][$eq]", match.id],
          ["populate", "deep"],
        ]),
      );
      return mapStrapiEntries(response)[0];
    },

    async fetchNeighbours(locale, article) {
      if (!article.date || article.id === undefined) {
        return { older: [], newer: [] };
      }
      const [olderResponse, newerResponse] = await Promise.all([
        fetchArticles(neighbourQuery(locale, article.date, article.id, "older")),
        fetchArticles(neighbourQuery(locale, article.date, article.id, "newer")),
      ]);
      return {
        older: mapStrapiEntries(olderResponse),
        newer: mapStrapiEntries(newerResponse).reverse(),
      };
    },
  };
};
