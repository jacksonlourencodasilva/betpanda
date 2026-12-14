import { BonusOffer, BonusUpcomingOffer, DepositRewardConfig, UserBonusView } from "../http/protocol";
import { UserAction, UserActionTypes } from "../user/UserActions";
import { BonusActions, BonusActionTypes } from "./BonusActions";

export enum RequestState {
  NONE,
  IN_PROGRESS,
  OK,
  ERROR,
}

export interface BonusStoreState {
  offers?: BonusOffer[];
  nextBonuses?: BonusUpcomingOffer[];
  activeBonuses?: UserBonusView[];
  offerState?: RequestState;
  nextBonusesState?: RequestState;
  activeBonusesState?: RequestState;
  claimOfferStatus: RequestState;
  claimErrorMessage?: string;
  lastSeenBonusOffer: number;
  hasFetchedLastSeenBonusOffer: boolean;
  displayTermsForBonusConfigId?: number;
  casinoBonusGameIds: { [index: string]: number[] };
  nextDepositRewards?: DepositRewardConfig[];
}

const initialState: BonusStoreState = {
  offers: [],
  nextBonuses: [],
  activeBonuses: [],
  offerState: RequestState.NONE,
  nextBonusesState: RequestState.NONE,
  activeBonusesState: RequestState.NONE,
  claimOfferStatus: RequestState.NONE,
  lastSeenBonusOffer: 0,
  hasFetchedLastSeenBonusOffer: false,
  casinoBonusGameIds: {},
  nextDepositRewards: [],
};

export function bonusReducer(state = initialState, action: BonusActions | UserAction): BonusStoreState {
  switch (action.type) {
    case BonusActionTypes.DISPLAY_TERMS:
      return { ...state, displayTermsForBonusConfigId: action.bonusConfigId };
    case BonusActionTypes.SET_LAST_SEEN:
      return { ...state, lastSeenBonusOffer: action.bonusOfferId, hasFetchedLastSeenBonusOffer: true };
    case BonusActionTypes.BONUS_OFFERS_REQUEST:
      return { ...state, offerState: RequestState.IN_PROGRESS, offers: [] };
    case BonusActionTypes.BONUS_OFFERS_RESPONSE:
      return { ...state, offers: action.offers, offerState: RequestState.OK };
    case BonusActionTypes.BONUS_OFFERS_ERROR:
      return { ...state, offerState: RequestState.ERROR, offers: [] };
    case BonusActionTypes.BONUS_NEXT_REQUEST:
      return { ...state, nextBonusesState: RequestState.IN_PROGRESS, offers: [] };
    case BonusActionTypes.BONUS_NEXT_RESPONSE:
      return { ...state, nextBonuses: action.bonuses, nextBonusesState: RequestState.OK };
    case BonusActionTypes.BONUS_NEXT_ERROR:
      return { ...state, nextBonusesState: RequestState.ERROR, offers: [] };
    case BonusActionTypes.ACTIVE_BONUSES_REQUEST:
      return { ...state, activeBonusesState: RequestState.IN_PROGRESS, activeBonuses: [] };
    case BonusActionTypes.ACTIVE_BONUSES_RESPONSE:
      return { ...state, activeBonuses: action.activeBonuses, activeBonusesState: RequestState.OK };
    case BonusActionTypes.ACTIVE_BONUSES_ERROR:
      return { ...state, activeBonusesState: RequestState.ERROR, activeBonuses: [] };
    case BonusActionTypes.CLAIM_BONUS_REQUEST:
      return { ...state, claimOfferStatus: RequestState.IN_PROGRESS, claimErrorMessage: undefined };
    case BonusActionTypes.CLAIM_BONUS_RESPONSE:
      return { ...state, claimOfferStatus: RequestState.OK, activeBonusesState: RequestState.OK, activeBonuses: [action.userBonus], offers: [] };
    case BonusActionTypes.CLAIM_BONUS_ERROR:
      return { ...state, claimOfferStatus: RequestState.ERROR, claimErrorMessage: action.errorMessage };
    case BonusActionTypes.BONUS_REQUEST_RESET:
      return {
        ...state,
        claimOfferStatus: RequestState.NONE,
        claimErrorMessage: undefined,
        activeBonusesState: RequestState.NONE,
        nextBonusesState: RequestState.NONE,
        offerState: RequestState.NONE,
      };
    case BonusActionTypes.BONUS_NEXT_REWARDS_REQUEST:
      return { ...state };
    case BonusActionTypes.BONUS_NEXT_REWARDS_RESPONSE:
      return { ...state, nextDepositRewards: action.rewards };
    case BonusActionTypes.BONUS_NEXT_REWARDS_ERROR:
      return { ...state, nextDepositRewards: [] };
    case BonusActionTypes.CASINO_BONUS_GAMES:
      return { ...state, casinoBonusGameIds: action.casinoBonusGameIds };
    case BonusActionTypes.BONUS_REQUEST_STATUS_RESET:
      return { ...state, claimOfferStatus: RequestState.NONE, claimErrorMessage: undefined };
    case UserActionTypes.LOGOUT:
      return { ...initialState };
    default:
      return state;
  }
}
