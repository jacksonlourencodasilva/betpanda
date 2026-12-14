import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useHistory, useLocation } from "react-router";
import { AppState } from "../../RootReducer";
import { getSearchValue, getSelectedPageId } from "../../selectors/casino-selectors";
import { CasinoActionTypes, selectFilter, selectGamesByFilter } from "../CasinoActions";

interface FilterParams {
  filterProviders: (ids: number[]) => void;
  filterFeatures: (ids: number[]) => void;
  selectedProviders: number[];
  selectedFeatures: number[];
}

export enum FilterType {
  PROVIDERS = "providers",
  FEATURES = "features",
}

export const getSelectedFilterIds = (key: string) => {
  const searchParams = new URLSearchParams(window.location.search);
  const providers = searchParams.get(key);
  return providers?.split(",").map((id) => parseInt(id)) ?? [];
};

export const useGetSelectedFilterIds = () => {
  const location = useLocation();

  return useCallback(
    (key: string, params?: URLSearchParams) => {
      const searchParams = params ?? new URLSearchParams(location.search);
      const providers = searchParams.get(key);
      return providers?.split(",").map((id) => parseInt(id)) ?? [];
    },
    [location.search],
  );
};

export const useCasinoFilterParams = (): FilterParams => {
  const dispatch = useDispatch();
  const history = useHistory();
  const location = useLocation();
  const getSelectedFilterIds = useGetSelectedFilterIds();
  // `state` is only read inside callbacks/effects below (never during render), so use the
  // store and read lazily via getState() instead of subscribing to the entire root state —
  // a whole-state useSelector rerenders on every store change and trips react-redux's dev check.
  const store = useStore<AppState>();
  const search = useSelector((state: AppState) => getSearchValue(state));
  const pageId = useSelector((state: AppState) => getSelectedPageId(state));
  const selectedProviders = useMemo(() => getSelectedFilterIds(FilterType.PROVIDERS), [getSelectedFilterIds]);
  const selectedFeatures = useMemo(() => getSelectedFilterIds(FilterType.FEATURES), [getSelectedFilterIds]);

  const onParamChange = useCallback(
    async (key: string, ids: number[]) => {
      dispatch(selectFilter());
      const params = new URLSearchParams(location.search);

      if (ids.length === 0) {
        params.delete(key);
        history.push({ ...location, search: params.toString() });
      } else {
        params.set(key, ids.join(","));
        history.push({
          ...location,
          search: params.toString(),
        });
      }

      const providers = getSelectedFilterIds(FilterType.PROVIDERS, params);
      const features = getSelectedFilterIds(FilterType.FEATURES, params);
      const games = await selectGamesByFilter(store.getState(), providers, features, search, pageId);
      dispatch({ type: CasinoActionTypes.SET_SELECTED_GAMES, games });
    },
    [history, location, dispatch, pageId, search, store, getSelectedFilterIds],
  );

  useEffect(() => {
    // This effect is used to filter games when a page is loaded with filter params(reloaded page etc.)
    const providers = getSelectedFilterIds(FilterType.PROVIDERS);
    const features = getSelectedFilterIds(FilterType.FEATURES);

    if (providers.length === 0 && features.length === 0) return;

    selectGamesByFilter(store.getState(), providers, features, search, pageId).then((games) => {
      dispatch({ type: CasinoActionTypes.SET_SELECTED_GAMES, games });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, location.search]);

  return {
    filterProviders: (ids: number[]) => onParamChange(FilterType.PROVIDERS, ids),
    filterFeatures: (ids: number[]) => onParamChange(FilterType.FEATURES, ids),
    selectedProviders,
    selectedFeatures,
  };
};

export const useClearAllFilterParams = () => {
  const history = useHistory();
  const location = useLocation();

  const clearAllFilterParams = useCallback(() => {
    history.push({
      ...location,
      search: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return clearAllFilterParams;
};

export const useIsFilterParamsActive = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  return params.has(FilterType.PROVIDERS) || params.has(FilterType.FEATURES);
};
