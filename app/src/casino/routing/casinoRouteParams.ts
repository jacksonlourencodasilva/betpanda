/** The path segments the casino lobby routes can carry. */
export interface CasinoRouteParams {
  name?: string;
  tabId?: string;
  pageId?: string;
  pageName?: string;
  catId?: string;
  catName?: string;
}

/**
 * Ids arrive as raw path segments, and a segment that is not a plain integer names no resource. Used
 * to decide whether an address exists, and to know a category route's id before the store selects it.
 *
 * Deliberately stricter than the `parseFloat`-based getters in CasinoTabView, and deliberately not a
 * replacement for them: those feed `selectTab`/`selectCategory`, so tightening them would change
 * which lobby the store selects.
 */
export const toResourceId = (segment?: string): number | undefined => (segment !== undefined && /^\d+$/.test(segment) ? Number(segment) : undefined);
