import { PopupStatus } from "./PopupReducer";

export enum PopupActionTypes {
  UPDATE_STATUS = "@popup/status",
  SET_CUSTOM_CONTEXT = "@popup/custom-context",
  MARK_POPUP_SHOWN = "@popup/mark-shown",
  CLEAR_SHOWN_POPUP = "@popup/clear-shown",
}

export type PopupType = "login" | "visit";

export type PopupActions =
  | { type: PopupActionTypes.UPDATE_STATUS; status: PopupStatus }
  | { type: PopupActionTypes.SET_CUSTOM_CONTEXT; updatedContext: unknown }
  | { type: PopupActionTypes.MARK_POPUP_SHOWN; popupId: string; popupType: PopupType }
  | { type: PopupActionTypes.CLEAR_SHOWN_POPUP; popupType: PopupType };

export const setPopupStatus = (status: PopupStatus) => ({ type: PopupActionTypes.UPDATE_STATUS, status: status });
export const setCustomContext = (updatedContext: unknown) => ({ type: PopupActionTypes.SET_CUSTOM_CONTEXT, updatedContext });
export const markPopupShown = (popupId: string, popupType: PopupType) => ({
  type: PopupActionTypes.MARK_POPUP_SHOWN,
  popupId,
  popupType,
});
export const clearShownPopup = (popupType: PopupType) => ({
  type: PopupActionTypes.CLEAR_SHOWN_POPUP,
  popupType,
});
