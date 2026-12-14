import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { useAppSelector } from "../RootReducer";
import { resolveRouteToRemember } from "./resolveRouteToRemember";
import { isHomeScreen, usePrevious } from "./ui/utils";

const setBodyClassByPath = (currentPath: string, prevPath?: string) => {
  if (prevPath) {
    const toRemove = getPartsFromPath(prevPath);
    if (toRemove.length > 0) {
      document.body.classList.remove(...toRemove);
    }
  }
  const toAdd = getPartsFromPath(currentPath);
  if (toAdd.length > 0) {
    document.body.classList.add(...toAdd);
  }
};
export const getPartsFromPath = (path?: string) => {
  if (!path || path.trim().length == 0) {
    return [];
  }
  const parts = path.split("/");
  const result = parts
    .filter((p) => p && p.trim().length > 0)
    .map(
      (p) =>
        "pn-" +
        p
          .trim()
          .toLowerCase()
          .replace(/([^a-zA-Z0-9-_])/g, ""),
    )
    .filter((p) => p.length > 0);
  return result;
};

const LastVisitedRoute = () => {
  const location = useLocation();
  const prevLocation = usePrevious(location.pathname);
  const settings = useAppSelector((state) => state.settings.settings);
  const lastEvaluatedPathname = useRef<string>();

  useEffect(() => {
    if (location.pathname != prevLocation) {
      setBodyClassByPath(location.pathname, prevLocation);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    localStorage.setItem("previousPath", `${prevLocation}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // A full page load (deep link or reload) renders before settings arrive, so its pathname is evaluated once they do
  // rather than on the first render.
  useEffect(() => {
    if (!settings || lastEvaluatedPathname.current === location.pathname || !isHomeScreen()) {
      return;
    }
    lastEvaluatedPathname.current = location.pathname;
    const routeToRemember = resolveRouteToRemember(location.pathname, settings);
    if (routeToRemember) {
      localStorage.setItem("LAST_VISITED_ROUTE", routeToRemember);
    }
  }, [location.pathname, settings]);

  return null;
};

export default LastVisitedRoute;
