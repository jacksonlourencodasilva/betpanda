import { UpcomingCashback } from "@/http/protocol";
import { RequestState } from "@/http/Types";
import { UserAction, UserActionTypes } from "@/user/UserActions";
import { CashbackAction, CashbackActionTypes } from "@/shared/cashback/CashbackActions";

export interface CashbackState {
  payload?: UpcomingCashback[];
  fetchStatus: RequestState;
  claimInstantStatus: Record<number, RequestState>;
}

const initialState: CashbackState = {
  payload: undefined,
  fetchStatus: RequestState.NONE,
  claimInstantStatus: {},
};

export function cashbackReducer(state = initialState, action: CashbackAction | UserAction): CashbackState {
  switch (action.type) {
    case CashbackActionTypes.CASHBACK_REQUEST:
      return { ...state, fetchStatus: RequestState.IN_PROGRESS };
    case CashbackActionTypes.CASHBACK_RESPONSE:
      return { ...state, fetchStatus: RequestState.OK, payload: action.payload };
    case CashbackActionTypes.CASHBACK_ERROR:
      return { ...state, fetchStatus: RequestState.ERROR };
    case CashbackActionTypes.CASHBACK_CLAIM_INSTANT_REQUEST:
      return {
        ...state,
        claimInstantStatus: { ...state.claimInstantStatus, [action.configId]: RequestState.IN_PROGRESS },
      };
    case CashbackActionTypes.CASHBACK_CLAIM_INSTANT_RESPONSE:
      return {
        ...state,
        claimInstantStatus: { ...state.claimInstantStatus, [action.configId]: RequestState.OK },
      };
    case CashbackActionTypes.CASHBACK_CLAIM_INSTANT_ERROR:
      return {
        ...state,
        claimInstantStatus: { ...state.claimInstantStatus, [action.configId]: RequestState.ERROR },
      };
    case UserActionTypes.LOGOUT:
      return { ...initialState };
    default:
      return state;
  }
}
