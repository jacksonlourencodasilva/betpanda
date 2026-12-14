import { Dispatch } from "redux";

import { BonusOffer, BonusUpcomingOffer, DepositRewardConfig, UserBonusView } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { AppDispatch, AppState } from "../RootReducer";
import { RequestState } from "./BonusReducer";
import { UserBonusService } from "./UserBonusService";

export enum BonusActionTypes {
  BONUS_OFFERS_REQUEST = "@bonus/offers/request",
  BONUS_OFFERS_RESPONSE = "@bonus/offers/response",
  BONUS_OFFERS_ERROR = "@bonus/offers/error",
  BONUS_NEXT_REQUEST = "@bonus/next/request",
  BONUS_NEXT_RESPONSE = "@bonus/next/response",
  BONUS_NEXT_ERROR = "@bonus/next/error",
  ACTIVE_BONUSES_REQUEST = "@bonus/active/request",
  ACTIVE_BONUSES_RESPONSE = "@bonus/active/response",
  ACTIVE_BONUSES_ERROR = "@bonus/active/error",
  CLAIM_BONUS_REQUEST = "@bonus/claim-offer/request",
  CLAIM_BONUS_RESPONSE = "@bonus/claim-offer/response",
  CLAIM_BONUS_ERROR = "@bonus/claim-offer/error",
  SET_LAST_SEEN = "@bonus/set/last-seen",
  DISPLAY_TERMS = "@bonus/display/terms",
  BONUS_REQUEST_RESET = "@bonus/clear/request-state",
  BONUS_NEXT_REWARDS_REQUEST = "@bonus/next-rewards/request",
  BONUS_NEXT_REWARDS_RESPONSE = "@bonus/next-rewards/response",
  BONUS_NEXT_REWARDS_ERROR = "@bonus/next-rewards/error",
  CASINO_BONUS_GAMES = "@bonus/casino-games/bonus-ids",
  BONUS_REQUEST_STATUS_RESET = "@bonus/clear/request-status-state",
}

export type BonusActions =
  | { type: BonusActionTypes.BONUS_OFFERS_REQUEST }
  | { type: BonusActionTypes.BONUS_OFFERS_RESPONSE; offers: BonusOffer[] }
  | { type: BonusActionTypes.BONUS_OFFERS_ERROR }
  | { type: BonusActionTypes.BONUS_NEXT_REQUEST }
  | { type: BonusActionTypes.BONUS_NEXT_RESPONSE; bonuses: BonusUpcomingOffer[] }
  | { type: BonusActionTypes.BONUS_NEXT_ERROR }
  | { type: BonusActionTypes.ACTIVE_BONUSES_REQUEST }
  | { type: BonusActionTypes.ACTIVE_BONUSES_RESPONSE; activeBonuses: UserBonusView[] }
  | { type: BonusActionTypes.ACTIVE_BONUSES_ERROR }
  | { type: BonusActionTypes.CLAIM_BONUS_REQUEST; offerId: number }
  | { type: BonusActionTypes.CLAIM_BONUS_RESPONSE; userBonus: UserBonusView }
  | { type: BonusActionTypes.CLAIM_BONUS_ERROR; errorMessage?: string }
  | { type: BonusActionTypes.SET_LAST_SEEN; bonusOfferId: number }
  | { type: BonusActionTypes.DISPLAY_TERMS; bonusConfigId?: number }
  | { type: BonusActionTypes.BONUS_NEXT_REWARDS_REQUEST }
  | { type: BonusActionTypes.BONUS_NEXT_REWARDS_RESPONSE; rewards: DepositRewardConfig[] }
  | { type: BonusActionTypes.BONUS_NEXT_REWARDS_ERROR }
  | { type: BonusActionTypes.CASINO_BONUS_GAMES; casinoBonusGameIds: { [index: string]: number[] } }
  | { type: BonusActionTypes.BONUS_REQUEST_RESET }
  | { type: BonusActionTypes.BONUS_REQUEST_STATUS_RESET };

export const setDisplayTermsForBonusConfigId = (bonusConfigId?: number) => {
  return {
    type: BonusActionTypes.DISPLAY_TERMS,
    bonusConfigId: bonusConfigId,
  };
};
const LAST_SEEN_BONUS_OFFER = "lastSeenBonusOffer";
export const setLastSeenBonusOfferId = (id: number, skipRemote?: boolean) => {
  if (!skipRemote) {
    getContainer()
      .getUserService()
      .updateUserSettings(LAST_SEEN_BONUS_OFFER, "" + id);
  }
  return { type: BonusActionTypes.SET_LAST_SEEN, bonusOfferId: id };
};
export const fetchLastSeenBonusOfferId = () => {
  return (dispatch: Dispatch) => {
    getContainer()
      .getUserService()
      .getUserSettings(LAST_SEEN_BONUS_OFFER)
      .then((r) => {
        const id = r ? parseInt(r) : -1;
        dispatch(setLastSeenBonusOfferId(id, true));
      });
  };
};

export const claimBonusOffer = (offerId: number) => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    if (getState().bonus.claimOfferStatus == RequestState.IN_PROGRESS) {
      return;
    }
    dispatch({ type: BonusActionTypes.CLAIM_BONUS_REQUEST });
    const service: UserBonusService = getContainer().getUserBonusService();
    try {
      const userBonus: UserBonusView = await service.claimBonusOffer(offerId);
      dispatch({ type: BonusActionTypes.CLAIM_BONUS_RESPONSE, userBonus: userBonus });
      localStorage.setItem("offersSeen", "0");
      return userBonus;
    } catch (e) {
      const error = e as { response?: { status?: number; data?: string } };
      const errorMessage = error.response?.status === 409 ? error.response?.data : undefined;
      dispatch({ type: BonusActionTypes.CLAIM_BONUS_ERROR, errorMessage });
    }
  };
};
export const fetchBonusInfo = () => {
  return async (dispatch: AppDispatch) => {
    const service: UserBonusService = getContainer().getUserBonusService();
    try {
      //first fetch any active bonuses
      dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_RESPONSE });
      const active = await service.getActiveBonuses();
      dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_RESPONSE, activeBonuses: active });
      if (!active || active.length == 0) {
        //no active bonuses, fetch active offers
        try {
          dispatch({ type: BonusActionTypes.BONUS_OFFERS_REQUEST });
          const offers = await service.getActiveBonusOffers();
          dispatch({ type: BonusActionTypes.BONUS_OFFERS_RESPONSE, offers: offers });
          // always fetch deposit rewards to populate offer-state cards with config data
          dispatch(fetchNextDepositRewards());
          if (!offers || offers.length == 0) {
            //if no offers fetch "next" bonuses
            dispatch(fetchNextBonuses());
          }
        } catch (e) {
          dispatch({ type: BonusActionTypes.BONUS_OFFERS_ERROR, error: e });
        }
      }
    } catch (e) {
      dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_ERROR, error: e });
    }
  };
};
export const fetchActiveBonuses = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_REQUEST });
    try {
      const service: UserBonusService = getContainer().getUserBonusService();
      const active: UserBonusView[] = await service.getActiveBonuses();
      dispatch({ type: BonusActionTypes.BONUS_OFFERS_RESPONSE, activeBonuses: active });
    } catch (e) {
      dispatch({ type: BonusActionTypes.ACTIVE_BONUSES_ERROR, error: e });
    }
  };
};
export const fetchBonusOffers = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: BonusActionTypes.BONUS_OFFERS_REQUEST });
    try {
      const service: UserBonusService = getContainer().getUserBonusService();
      const offers: BonusOffer[] = await service.getActiveBonusOffers();
      dispatch({ type: BonusActionTypes.BONUS_OFFERS_RESPONSE, offers: offers });
    } catch (e) {
      dispatch({ type: BonusActionTypes.BONUS_OFFERS_ERROR, error: e });
    }
  };
};

export const fetchNextBonuses = () => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: BonusActionTypes.BONUS_NEXT_REQUEST });
    try {
      const service: UserBonusService = getContainer().getUserBonusService();
      const settings = await getState().settings;
      const currencies = settings.settings && settings.settings.currencies;
      const bonuses: BonusUpcomingOffer[] = [];

      if (currencies === undefined) {
        dispatch({ type: BonusActionTypes.BONUS_NEXT_ERROR });
        return;
      }

      if (currencies != undefined) {
        await currencies.forEach((curr) => {
          curr.code &&
            service.getNextBonuses(curr.code).then((res) => {
              bonuses.push(...res);
              dispatch({ type: BonusActionTypes.BONUS_NEXT_RESPONSE, bonuses: bonuses });
            });
        });
      }
    } catch (e) {
      dispatch({ type: BonusActionTypes.BONUS_NEXT_ERROR, error: e });
    }
  };
};

export const fetchNextDepositRewards = () => {
  return async (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: BonusActionTypes.BONUS_NEXT_REWARDS_REQUEST });
    try {
      const service: UserBonusService = getContainer().getUserBonusService();
      const settings = await getState().settings;
      const currencies = settings.settings && settings.settings.currencies;

      if (currencies === undefined) {
        dispatch({ type: BonusActionTypes.BONUS_NEXT_REWARDS_ERROR });
        return;
      }

      const codes = currencies.map((curr) => curr.code).filter((code): code is string => !!code);
      const results = await Promise.all(codes.map((code) => service.getNextDepositRewards(code)));
      const rewards = results.flat();
      dispatch({ type: BonusActionTypes.BONUS_NEXT_REWARDS_RESPONSE, rewards });
    } catch (e) {
      dispatch({ type: BonusActionTypes.BONUS_NEXT_REWARDS_ERROR });
    }
  };
};

export const fetchCasinoGamesByBonus = (bonusConfigId: number | undefined) => {
  return async (dispatch: Dispatch) => {
    if (bonusConfigId == null) return;

    const service: UserBonusService = getContainer().getUserBonusService();
    try {
      const casinoBonusGameIds = await service.getCasinoGamesByBonus(bonusConfigId);

      dispatch({ type: BonusActionTypes.CASINO_BONUS_GAMES, casinoBonusGameIds });
    } catch (error) {
      error;
    }
  };
};

export const clearRequestState = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: BonusActionTypes.BONUS_REQUEST_RESET });
  };
};

export const clearRequestStatusState = () => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: BonusActionTypes.BONUS_REQUEST_STATUS_RESET });
  };
};
