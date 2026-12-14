import { useCallback, useEffect } from "react";
import { RouteComponentProps, useLocation } from "react-router";
import { DynamicModalContent } from "../../contenful/types";
import { ManualLoginRequest } from "../../http/protocol";
import { PATH } from "./UserModalController";

const MODAL_PARAMS = ["type", "modal", "mode"];

export interface PathProps extends Partial<RouteComponentProps> {
  path: { type?: PATH; modal?: string; mode?: string } | undefined;
  options?: { verification: boolean; newUser: boolean };
}

// An exited Metamap leaves an empty request in the store, so presence alone does not mean credentials to replay.
export const hasPendingLoginRequest = (request?: ManualLoginRequest): boolean => !!(request?.email || request?.phoneNumber);

export const isHomeScreen = () => window.location.pathname.split("/").slice(-1)[0] === PATH.MODE;

export const removeModalSearchParams = (currentParams: URLSearchParams) => {
  MODAL_PARAMS.forEach((param) => currentParams.delete(param));
  return currentParams.toString();
};

export const setModalPath = ({ path, history, options }: PathProps) => {
  if (!history) return;

  // Read the current query string from the live browser URL rather than react-router's
  // history.location.search. Betby writes its `bt-path` deep link to the address bar via the
  // native History API, which react-router v5 does not observe, so history.location.search can
  // lag the real URL by a navigation. Sourcing from window.location.search ensures opening or
  // closing a modal preserves whatever is currently in the address bar (e.g. bt-path). See NS-2019.
  const currentParams = new URLSearchParams(window.location.search);

  if (path === undefined) {
    removeModalSearchParams(currentParams);
  } else {
    let pathOption = isHomeScreen() ? { ...path, mode: PATH.MODE } : path;

    if (options && options.verification) {
      if (isHomeScreen()) {
        pathOption = { type: PATH.VERIFY_EMAIL, modal: options.newUser ? PATH.NEW_USER : PATH.MODAL_TYPE, mode: PATH.MODE };
      } else {
        pathOption = { type: PATH.VERIFY_EMAIL, modal: options.newUser ? PATH.NEW_USER : PATH.MODAL_TYPE };
      }
    }

    Object.entries(pathOption).forEach(([key, value]) => {
      if (value !== undefined) {
        currentParams.set(key, value);
      }
    });
  }

  history.push({
    search: currentParams.toString(),
  });
};

export function useClickOutside<T extends HTMLElement = HTMLElement>(ref: React.RefObject<T>, callback: () => void) {
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (event.button !== 0) return;
      if (ref.current && !ref.current.contains(event.target as Node)) {
        callback();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [ref, callback]);
}

export const getDynamicContentByType = (modalContent: DynamicModalContent[], type: PATH): Partial<DynamicModalContent> => {
  let targetContent = {};
  if (modalContent) {
    modalContent.forEach((content) => {
      if (content.modalType?.includes(type) ?? false) {
        targetContent = content;
      }
    });
  }
  return targetContent;
};

export const hasContent = (modalContent: DynamicModalContent[], type: PATH) => {
  let isActive = false;
  if (modalContent) {
    if (getDynamicContentByType(modalContent, type).active) {
      isActive = true;
    }
  }
  return isActive;
};

export const getPathType = (str: string) => {
  const searchParam = new URLSearchParams(str);
  const type = searchParam.get("type");
  return type;
};

export const useGetQueryParamValues = (params: Array<string>) => {
  const location = useLocation();

  return useCallback(() => {
    const searchParams = new URLSearchParams(location.search);
    return params.map((param) => searchParams.get(param));
  }, [location.search, params]);
};
