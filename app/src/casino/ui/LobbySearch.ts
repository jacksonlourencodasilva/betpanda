import { useDispatch } from "react-redux";
import { Dispatch } from "redux";
import { updateSearchValue } from "../CasinoActions";
import { FilterType, getSelectedFilterIds, useCasinoFilterParams } from "./CasinoFilterParams";

export const doLobbySearch = (dispatch: Dispatch) => (value: string, pageId?: number) => {
  const providers = getSelectedFilterIds(FilterType.PROVIDERS);
  const features = getSelectedFilterIds(FilterType.FEATURES);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return dispatch(updateSearchValue(value, pageId, providers, features) as any);
};

export const useDoLobbySearch = () => {
  const dispatch = useDispatch();
  const { selectedProviders, selectedFeatures } = useCasinoFilterParams();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (value: string, pageId?: number) => dispatch(updateSearchValue(value, pageId, selectedProviders, selectedFeatures) as any);
};
