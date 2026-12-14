import { createSelector } from "reselect";
import { Jackpot } from "../http/protocol";
import { AppState } from "../RootReducer";
import { getIsGlifeContext } from "./settings-selectors";
import { getAppMode } from "./user-selectors";

// Stable reference so this input selector doesn't break downstream memoization
// (a fresh `[]` on every call trips reselect's input-stability dev check).
const EMPTY_JACKPOTS: Jackpot[] = [];
export const getJackpots = (state: AppState) => state.casino.jackpots ?? EMPTY_JACKPOTS;
export const getIsEmbeddedAppMode = (state: AppState) => getAppMode(state) === "EMBEDDED";
export const getIsGlifeAndEmbedded = createSelector([getIsGlifeContext, getIsEmbeddedAppMode], (isGlife, isEmbedded) => isGlife && isEmbedded);
