import { ClaimResult, UpcomingCashback } from "@/http/protocol";
import { getContainer } from "@/ioc/IOCSetup";
import { AppDispatch } from "@/RootReducer";

export enum CashbackActionTypes {
  CASHBACK_REQUEST = "@cashback/request",
  CASHBACK_RESPONSE = "@cashback/response",
  CASHBACK_ERROR = "@cashback/error",
  CASHBACK_CLAIM_INSTANT_REQUEST = "@cashback/claim-instant/request",
  CASHBACK_CLAIM_INSTANT_RESPONSE = "@cashback/claim-instant/response",
  CASHBACK_CLAIM_INSTANT_ERROR = "@cashback/claim-instant/error",
}

export type CashbackAction =
  | { type: CashbackActionTypes.CASHBACK_REQUEST }
  | { type: CashbackActionTypes.CASHBACK_RESPONSE; payload: UpcomingCashback[] }
  | { type: CashbackActionTypes.CASHBACK_ERROR }
  | { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_REQUEST; configId: number }
  | { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_RESPONSE; configId: number }
  | { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_ERROR; configId: number };

export const fetchCashback = (): ((dispatch: AppDispatch) => Promise<void>) => {
  return async (dispatch: AppDispatch): Promise<void> => {
    const fetchRequestAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_REQUEST };
    dispatch(fetchRequestAction);
    try {
      const payload = await getContainer().getCashbackService().getCashbackState();
      const fetchResponseAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_RESPONSE, payload };
      dispatch(fetchResponseAction);
    } catch {
      const fetchErrorAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_ERROR };
      dispatch(fetchErrorAction);
    }
  };
};

export const claimInstantCashback = (configId: number): ((dispatch: AppDispatch) => Promise<ClaimResult | undefined>) => {
  return async (dispatch: AppDispatch): Promise<ClaimResult | undefined> => {
    const claimRequestAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_REQUEST, configId };
    dispatch(claimRequestAction);
    try {
      const result = await getContainer().getCashbackService().claimInstant(configId);
      const claimResponseAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_RESPONSE, configId };
      dispatch(claimResponseAction);
      dispatch(fetchCashback());
      return result;
    } catch {
      const claimErrorAction: CashbackAction = { type: CashbackActionTypes.CASHBACK_CLAIM_INSTANT_ERROR, configId };
      dispatch(claimErrorAction);
      return undefined;
    }
  };
};
