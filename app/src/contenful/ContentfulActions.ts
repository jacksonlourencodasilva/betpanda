import { Asset, Entry, EntryCollection } from "contentful";
import { Dispatch } from "redux";
import ContentfulClientService from "../contenful/ContentfulClientService";
import { AppMode } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { AppState } from "../RootReducer";
import { writeCmsCache } from "./ContentfulCache";
import { ContentStatus } from "./ContentfulReducer";
import {
  BaseContent,
  ContentModelName,
  FooterPayload,
  InfoPage,
  InfoPagePayload,
  LandingPagePayload,
  NotFoundPageContent,
  OnboardingPagePayload,
  PanelSection,
  PokerPagePayload,
  PopupAppInstall,
  PopupManager,
  PromoPage,
  STRAPI_COLLECTIONS,
} from "./types";

export enum ContentfulActionTypes {
  FETCH_ENTRIES_REQUEST = "@contentful/entries/request",
  FETCH_ENTRIES_SUCCESS = "@contentful/entries/response",
  FETCH_ENTRIES_ERROR = "@contentful/entries/error",
  FETCH_MULTIPLE_ENTRIES_REQUEST = "@contentful/multipleentries/request",
  FETCH_MULTIPLE_ENTRIES_SUCCESS = "@contentful/multipleentries/response",
  FETCH_MULTIPLE_ENTRIES_ERROR = "@contentful/multipleentries/error",
  CHANGE_LNG = "@contentful/changelng/set",
  HYDRATE_FROM_CACHE = "@contentful/entries/hydrate-cache",
}

export type ContenfulActions =
  | { type: ContentfulActionTypes.FETCH_ENTRIES_REQUEST; contentModelName: ContentModelName }
  | {
      type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS;
      contentModelName: ContentModelName;
      payload:
        | LandingPagePayload
        | OnboardingPagePayload
        | PokerPagePayload
        | PopupAppInstall
        | PopupManager
        | InfoPagePayload
        | PromoPage
        | PanelSection
        | FooterPayload;
    }
  | { type: ContentfulActionTypes.FETCH_ENTRIES_ERROR; error: string; contentModelName: ContentModelName }
  | { type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_REQUEST; contentModelName: ContentModelName }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_SUCCESS; contentModelName: ContentModelName; payload: any }
  | { type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_ERROR; error: string; contentModelName: ContentModelName }
  | { type: ContentfulActionTypes.CHANGE_LNG }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { type: ContentfulActionTypes.HYDRATE_FROM_CACHE; contentModelName: ContentModelName; payload: any };

/**
 * @deprecated use fetchAndParseContent
 */
export const fetchContent = (contentModelName: ContentModelName, locale?: string, listType?: boolean) => {
  return fetchAndParseContent(contentModelName, locale, listType);
};

/**
 * Fetch multiple content models at the same time, only fetch content models with one entry (such as landingpage, onboarding page etc)
 * @param models
 * @param locale
 */
export const fetchMultiple = (models: ContentModelName[], locale?: string) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    const toLoad = models.filter((m) => getState().contentful?.contentModelStatus?.[m] != ContentStatus.SUCCESS);
    toLoad.forEach((m) => dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_REQUEST, contentModelName: m }));
    const service = getContainer().getContentfulClientService();
    const entries = await service.getEntriesForMultipleTypes(models, locale);
    const result: BaseContent[] = mapContentList(entries);
    result.forEach((r) => {
      dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS, contentModelName: r._contentType, payload: r });
    });
  };
};

export const getStrapiModel = (model: ContentModelName) => {
  if (!getContainer().getStrapiClient().isEnabled()) {
    return undefined;
  }
  return STRAPI_COLLECTIONS.find((m) => m.model === model);
};

export const fetchAndParseContentByNameId = async <T>(contentModelName: ContentModelName, nameId: string, lng?: string): Promise<T[]> => {
  const strapi = getStrapiModel(contentModelName);
  if (!strapi) {
    return Promise.reject();
  }
  const l = getContainer().getSettingsService().getActiveLocale().code;
  const resp = await getContainer()
    .getStrapiClient()
    .fetchContentByNameId(strapi.path + (strapi.single ? "" : "s"), nameId, lng ?? l);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const content = mapStrapiContent<T>(resp as any);
  return content as T[];
};

export const fetchAndParseContentByModel = async <T>(contentModelName: ContentModelName, lng: string): Promise<T[]> => {
  const service = getContainer().getContentfulClientService();
  const strapiClient = getContainer().getStrapiClient();
  const strapi = getStrapiModel(contentModelName);
  if (strapi && strapiClient.isEnabled()) {
    const resp = await getContainer()
      .getStrapiClient()
      .fetchContent(strapi.path + (strapi.single ? "" : "s"), lng);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return mapStrapiContent(resp as any);
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e: EntryCollection<any> = await service.getUserLevelsPage(lng);
    return mapContentList(e);
  }
};
export const fetchAndParseContentByMode = (contentModelName: ContentModelName, appmode: AppMode, locale?: string) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    try {
      const status = getState()?.contentful?.contentModelStatus?.[contentModelName];
      if (status == ContentStatus.SUCCESS || status == ContentStatus.IN_PROGRESS) {
        return;
      }

      const strapi = getStrapiModel(contentModelName);
      if (strapi) {
        const l = getContainer().getSettingsService().getActiveLocale().code;
        const resp = await getContainer()
          .getStrapiClient()
          .fetchContent(strapi.path + (strapi.single ? "" : "s"), l);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let content: LandingPagePayload[] = mapStrapiContent(resp as any);
        const siteNameId = getContainer().getSettingsService().getSettingsData()?.siteNameId ?? "default";
        if (content?.length > 0) {
          if (!siteNameId || siteNameId === "default") {
            content = content.filter((c) => !c.siteNameId || c.siteNameId === "default");
          } else {
            const all = content;
            content = content.filter((c) => c.siteNameId === siteNameId);
            if (content.length == 0) {
              // fallback to content without any siteNameId
              content = all.filter((c) => !c.siteNameId);
            }
          }

          let contentWithMode: LandingPagePayload[] = [];
          if (appmode && appmode.trim().length > 0) {
            contentWithMode = content.filter((c) => c.appmode == appmode);
          }
          if (contentWithMode.length > 0) {
            content = contentWithMode;
          }
        }

        dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS, contentModelName: contentModelName, payload: content[0] });
        if (content[0]) {
          writeCmsCache(contentModelName, content[0], l, appmode ?? "", siteNameId);
        }
      } else {
        // Legacy Contentful fallback: reached only when Strapi is not enabled
        // (StrapiClient.isEnabled() === false, i.e. no Strapi base URL configured).
        // The writeCmsCache below mirrors the Strapi branch so this path still gets
        // the landing-page SWR cache (LCP fix) if any operator turns out to run it.
        // TODO(NS-1949): once it is confirmed that no operator uses the Contentful
        // path, delete this branch (and its cache write) as dead code.
        dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_REQUEST, contentModelName: contentModelName });
        const contentfulClientService: ContentfulClientService = getContainer().getContentfulClientService();
        let data;
        try {
          data = await contentfulClientService.getEntries(contentModelName, locale);
        } catch (e) {
          data = await contentfulClientService.getEntries(contentModelName, undefined);
        }
        if (data && data.items && data.items.length > 0) {
          let content = mapContentList(data);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let contentWithMode: any[] = [];
          const siteNameId = getContainer().getSettingsService().getSettingsData()?.siteNameId ?? "default";
          if (siteNameId === "default") {
            content = content.filter((c) => !c.siteNameId || c.siteNameId === "default");
          } else {
            content = content.filter((c) => c.siteNameId === siteNameId);
          }
          content.forEach((c: LandingPagePayload) => {
            if (c.appmode == appmode) {
              contentWithMode.push(c);
            }
            if (!c.appmode) {
              contentWithMode = content;
            }
          });
          if (contentWithMode.length == 0) {
            contentWithMode = content;
          }
          dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS, contentModelName: contentModelName, payload: contentWithMode[0] });
          if (contentWithMode[0]) {
            writeCmsCache(contentModelName, contentWithMode[0], locale ?? "", appmode ?? "", siteNameId);
          }
        } else {
          dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_ERROR, contentModelName: contentModelName, error: "no content" });
        }
      }
    } catch (e) {
      dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_ERROR, contentModelName: contentModelName, error: e });
    }
  };
};

export const hasStrapiSupport = (m: ContentModelName) => {
  if (STRAPI_COLLECTIONS.find((c) => c.model === m)) {
    return true;
  }
  return false;
};

interface StrapiResponse {
  data: StrapiContent[] | StrapiContent;
}
interface StrapiContent {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  attributes: { [key: string]: any };
}
export function mapStrapiContent<T>(resp: StrapiResponse): T[] {
  //console.log("strapi response = ", resp);
  if (resp.data && Array.isArray(resp.data)) {
    const mapped = resp.data.map((c) => {
      let obj = c.attributes;
      obj = mapStrapiAttributes(obj);
      return obj;
    });
    //console.log("strapi response mapped = ", mapped);
    return mapped as T[];
  } else {
    return [mapStrapiAttributes(resp.data?.attributes)] as T[];
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapStrapiImage(m: any) {
  return {
    fields: {
      file: {
        url: m.url,
        contentType: m.mime,
        details: {
          image: {
            width: m.width,
            height: m.height,
          },
        },
      },
      title: m.alternativeText,
      description: m.caption,
    },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapStrapiAttributes(m: any) {
  if (!m) {
    return m;
  }

  if (m.ext && m.url) {
    const img = mapStrapiImage(m);
    return img;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const obj: any = {};
  const keys = Object.keys(m);
  keys.forEach((k) => {
    if ((m[k]?.data && !Array.isArray(m[k]?.data)) || m[k]?.data === null) {
      obj[k] = mapStrapiAttributes(m[k]?.data?.attributes);
    } else if (typeof m[k] == "object" && (Array.isArray(m[k]) || Array.isArray(m[k]?.data))) {
      if (Array.isArray(m[k]?.data)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        obj[k] = m[k].data.map((v: any) => mapStrapiAttributes(v.attributes ?? v));
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        obj[k] = m[k].map((v: any) => mapStrapiAttributes(v));
      }
    } else if (typeof m[k] == "object") {
      obj[k] = mapStrapiAttributes(m[k]);
    } else {
      if (k === "id") {
        //make it backwards compatible with contentful
        obj["_id"] = "strapi_" + m[k];
      }
      obj[k] = m[k];
    }
  });

  return obj;
}

export const fetchAndParseContent = (
  contentModelName: ContentModelName,
  locale?: string,
  listType?: boolean,
  ids?: string[],
  appmode?: AppendMode | undefined,
  limit?: number,
) => {
  if (ids) {
    listType = true;
  }

  return async (dispatch: Dispatch, getState: () => AppState) => {
    try {
      const status = getState()?.contentful?.contentModelStatus?.[contentModelName];
      if (status == ContentStatus.SUCCESS || status == ContentStatus.IN_PROGRESS) {
        return;
      }

      const strapi = getStrapiModel(contentModelName);
      if (strapi) {
        const l = getContainer().getSettingsService().getActiveLocale().code;
        const response = await getContainer()
          .getStrapiClient()
          .fetchContent(strapi.path + (strapi.single ? "" : "s"), l);

        const content = mapStrapiContent(response as StrapiResponse);
        dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS, contentModelName: contentModelName, payload: listType ? content : content[0] });
      } else {
        dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_REQUEST, contentModelName: contentModelName });
        const contentfulClientService: ContentfulClientService = getContainer().getContentfulClientService();
        let data;
        try {
          data = await contentfulClientService.getEntries(contentModelName, locale, ids, limit || 100);
        } catch (e) {
          data = await contentfulClientService.getEntries(contentModelName, undefined, ids, limit || 100);
        }
        if (data && data.items && data.items.length > 0) {
          const content = mapContentList(data);
          dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_SUCCESS, contentModelName: contentModelName, payload: listType ? content : content[0] });
        } else {
          dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_ERROR, contentModelName: contentModelName, error: "no content" });
        }
      }
    } catch (e) {
      dispatch({ type: ContentfulActionTypes.FETCH_ENTRIES_ERROR, contentModelName: contentModelName, error: e });
    }
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapContentList = (entries: EntryCollection<any>): any[] => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const content: any[] = entries.items
    .map((e) => {
      return mapContent(e, entries.includes);
    })
    .filter((e) => !!e);
  return content;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapContent = (entry: Entry<any>, includes: any) => {
  if (!entry) {
    return undefined;
  }
  if (!entry.fields) {
    return mapOne(entry, includes);
  }
  const keys = Object.keys(entry.fields);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapped: any = {};
  keys.forEach((k) => {
    const value = entry.fields[k];
    mapped[k] = mapOne(value, includes);
  });
  if (entry.sys?.contentType?.sys?.id) {
    mapped["_contentType"] = entry.sys.contentType.sys.id;
  }
  if (entry.sys.id) {
    mapped["_id"] = entry.sys.id;
  }
  return mapped;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapArray = (arr: any[], includes: any): any[] => {
  if (arr && arr.length > 0) {
    return arr.map((a) => {
      return mapContent(a, includes);
    });
  } else {
    return [];
  }
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapOne = (value: any, includes: any): any => {
  if (Array.isArray(value)) {
    return mapArray(value, includes);
  } else if (value.sys && value.sys.type === "Link" && value.sys.linkType == "Entry" && value.sys.id) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const linkedEntry = includes.Entry.find((e: Entry<any>) => e.sys.id === value.sys.id);
    if (linkedEntry) {
      return mapContent(linkedEntry, includes);
    } else {
      return undefined;
    }
  } else if (value.sys && value.sys.type == "Link" && value.sys.linkType == "Asset" && value.sys.id) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const linkedAsset: Asset = includes.Asset.find((e: Asset) => e.sys.id === value.sys.id);
    if (linkedAsset && linkedAsset.fields) {
      return linkedAsset;
    } else {
      return undefined;
    }
  } else if (value.sys && value.sys.type == "Asset" && value.fields?.file) {
    return value;
  } else if (value.nodeType == "document" && value.content) {
    return value;
  } else if (!value.sys) {
    return value;
  } else if (value.sys.type == "Entry") {
    return mapContent(value, includes);
  } else {
    return undefined;
  }
};

export const fetchMultipleContent = (contentModelName: ContentModelName, locale?: string) => {
  return async (dispatch: Dispatch) => {
    try {
      dispatch({ type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_REQUEST });
      const contentfulClientService: ContentfulClientService = getContainer().getContentfulClientService();
      let data;
      try {
        data = await contentfulClientService.getEntries(contentModelName, locale);
      } catch (e) {
        data = await contentfulClientService.getEntries(contentModelName);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pages: any = {};
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      pages["pages"] = data.items.map((item: any) => item.fields);
      dispatch({ type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_SUCCESS, contentModelName: contentModelName, payload: pages });
    } catch (e) {
      dispatch({ type: ContentfulActionTypes.FETCH_MULTIPLE_ENTRIES_ERROR, error: e });
    }
  };
};
export const fetchPromoPage = async (page: string, lng: string) => {
  const service = getContainer().getContentfulClientService();
  const strapiClient = getContainer().getStrapiClient();
  if (strapiClient.isEnabled()) {
    return await fetchAndParseContentByNameId<PromoPage>(ContentModelName.PROMOPAGE, page, lng);
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e: EntryCollection<any> = await service.getPromoPage(page, lng);
    return mapContentList(e);
  }
};

export const fetchInfoPage = async (page: string, lng: string) => {
  const service = getContainer().getContentfulClientService();
  const strapiClient = getContainer().getStrapiClient();
  if (strapiClient.isEnabled()) {
    return await fetchAndParseContentByNameId<InfoPage>(ContentModelName.INFOPAGE, page, lng);
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e: EntryCollection<any> = await service.getInfoPage(page, lng);
    return mapContentList(e);
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const fetchUserLevelsPage = async (lng: string): Promise<any[]> => {
  return fetchAndParseContentByModel(ContentModelName.USERLEVELS, lng);
};

/**
 * Fetch the singleton 404 / not-found page content from Strapi.
 *
 * Defensive by design: the CMS content type is created later by the CMS owner,
 * so this resolves to `undefined` (never throws) when Strapi is disabled or the
 * content type / entry is absent. Callers render coded i18n defaults and swap in
 * CMS content only when it is present.
 */
export const fetchNotFoundPage = async (lng: string): Promise<NotFoundPageContent | undefined> => {
  // Gate on the Strapi model: returns undefined when Strapi is disabled or the
  // content type is not registered, so we never hit the Contentful fallback.
  if (!getStrapiModel(ContentModelName.NOTFOUNDPAGE)) {
    return undefined;
  }
  try {
    const content = await fetchAndParseContentByModel<NotFoundPageContent>(ContentModelName.NOTFOUNDPAGE, lng);
    return content?.[0];
  } catch (error) {
    // Swallow intentionally: this page is the 404 target, so a CMS fetch
    // failure must still render the coded defaults rather than throw.
    return undefined;
  }
};

export const changeLng = () => ({ type: ContentfulActionTypes.CHANGE_LNG });
