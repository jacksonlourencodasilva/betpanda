import { Dispatch } from "redux";
import { UserJourneyAndAttributes } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";

export enum UserJourneyActionTypes {
  REQUEST = "@journey/request",
  RESPONSE = "@journey/response",
  ERROR = "@journey/error",
}
export type UserJourneyAction =
  | { type: UserJourneyActionTypes.REQUEST }
  | { type: UserJourneyActionTypes.RESPONSE; journey: UserJourneyAndAttributes }
  | { type: UserJourneyActionTypes.ERROR };

export function fetchJourneys() {
  return (dispatch: Dispatch) => {
    dispatch({ type: UserJourneyActionTypes.REQUEST });
    getContainer()
      .getUserService()
      .fetchUserJourney()
      .then((r) => {
        dispatch({ type: UserJourneyActionTypes.RESPONSE, journey: r });
      })
      .catch(() => {
        dispatch({ type: UserJourneyActionTypes.ERROR });
      });
  };
}
