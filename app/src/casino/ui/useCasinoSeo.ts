import { useEffect } from "react";
import { ContentModelName } from "../../contenful/types";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState, useAppDispatch, useAppSelector } from "../../RootReducer";
import { getStatusForContent } from "../../selectors/content-selectors";
import { fetchCasinoAdminSeo } from "../CasinoActions";
import { CasinoAdminSeoState, CasinoStatus, StandaloneCategoryStatus } from "../CasinoReducer";
import {
  CasinoCanonicalTargetInputType,
  CasinoCanonicalTargetType,
  isCasinoCanonicalSettled,
  isCasinoSeoReady,
  resolveCasinoCanonicalTarget,
  ResolvedCasinoSeo,
  resolveCasinoSeo,
} from "../casinoSeo";
import { CanonicalLinksType, CanonicalOverridesType, servedCanonicalLinks } from "../../utils/canonicalLinks";

export interface CasinoSeoResultType {
  seo: ResolvedCasinoSeo;
  /** The canonical and hreflang alternates; undefined on routes without a canonical and while the resource is unknown. */
  links?: CanonicalLinksType;
  /** True once the crawler snapshot may be taken. */
  ready: boolean;
}

export interface CasinoCanonicalSourceType extends CasinoCanonicalTargetInputType {
  /** The standalone category fetch's status, only when it is for the route's category. */
  standaloneCategoryStatus: StandaloneCategoryStatus | undefined;
}

/** A failed admin SEO request has no overrides, so the page keeps its self-referencing canonical. */
const canonicalOverrides = (adminSeo: CasinoAdminSeoState | undefined, target: CasinoCanonicalTargetType): CanonicalOverridesType | undefined => {
  if (adminSeo?.status !== CasinoStatus.DONE || target.id === undefined) {
    return undefined;
  }
  const overrides = target.kind === "category" ? adminSeo.data?.canonicalOverrides?.categories : adminSeo.data?.canonicalOverrides?.tabs;
  return overrides?.[target.id];
};

export interface CasinoSeoInputType {
  /**
   * The selected tab. On a category route, the default page's first tab instead: resolution ignores
   * tabs there, so the tab only gates readiness.
   */
  seoTabId: number | undefined;
  /** Tabs of the page in view. */
  validTabIds: number[];
  casinoPageId: number | undefined;
  /** Maintenance or a disabled casino, where the lobby never mounts. */
  lobbyHidden: boolean;
  /** The resource the URL shows, from the route and the lobby tree. */
  canonicalSource: CasinoCanonicalSourceType;
}

/** Resolves the head of a casino page, tab or category from admin, and when it is safe to snapshot it. */
export const useCasinoSeo = ({ seoTabId, validTabIds, casinoPageId, lobbyHidden, canonicalSource }: CasinoSeoInputType): CasinoSeoResultType => {
  const dispatch = useAppDispatch();
  const casinoPageContentStatus = useAppSelector((app: AppState) => getStatusForContent(app, ContentModelName.CASINO_PAGE));
  const adminSeo = useAppSelector((app: AppState) => app.casino.adminSeo);
  const lobbyStatus = useAppSelector((app: AppState) => app.casino.status);
  const selectedPageId = useAppSelector((app: AppState) => app.casino.selectedPageId);
  const settings = useAppSelector((app: AppState) => app.settings.settings);
  const activeLocale = getContainer().getSettingsService().getActiveLocale().code;

  // The fetch is dispatched in an effect, so the first render after a locale switch still holds the previous locale.
  const adminSeoForLocale = adminSeo?.locale === activeLocale ? adminSeo : undefined;
  const seo = resolveCasinoSeo(seoTabId, validTabIds, adminSeoForLocale?.data, canonicalSource.route.categoryId);
  const target = resolveCasinoCanonicalTarget(canonicalSource);
  const links = target ? servedCanonicalLinks(target.path, settings, canonicalOverrides(adminSeoForLocale, target)) : undefined;
  const canonicalSettled = isCasinoCanonicalSettled({
    route: canonicalSource.route,
    target,
    lobbyStatus,
    standaloneCategoryStatus: canonicalSource.standaloneCategoryStatus,
  });
  const ready = isCasinoSeoReady({
    lobbyHidden,
    lobbyStatus,
    casinoPageId,
    casinoPageContentStatus,
    adminSeo: adminSeoForLocale,
    selectedTabId: seoTabId,
    selectedPageId,
    validTabIds,
    canonicalSettled,
  });

  useEffect(() => {
    dispatch(fetchCasinoAdminSeo(activeLocale));
  }, [dispatch, activeLocale]);

  return { seo, links, ready };
};
