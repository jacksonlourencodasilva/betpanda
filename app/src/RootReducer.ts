import { composeWithDevTools } from "@redux-devtools/extension";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import { createStore, applyMiddleware, combineReducers, AnyAction } from "redux";
import thunk, { ThunkDispatch } from "redux-thunk";
import { bonusReducer, BonusStoreState } from "./bonus/BonusReducer";
import { casinoReducer, CasinoState } from "./casino/CasinoReducer";
import { contentfulReducer, ContentfulState } from "./contenful/ContentfulReducer";
import { userJourneyReducer, UserJourneyState } from "./journey/UserJourneyReducer";
import { messageReducer, MessageState } from "./messages/MessagesReducer";
import { navigationReducer, NavigationState } from "./navigation/NavigationReducer";
import { PaymentsState, paymentsReducer } from "./payments/PaymentsReducer";
import { popupReducer, PopupState } from "./popup/PopupReducer";
import { cashbackReducer, CashbackState } from "./shared/cashback/CashbackReducer";
import { userRewardReducer, UserRewardState } from "./rewards/UserRewardReducer";
import { settingsReducer, SettingsState } from "./settings/SettingsReducer";
import { storeReducer, StoreState } from "./store/StoreReducer";
import { userReducer, UserState } from "./user/UserReducer";
export interface AppState {
  user: UserState;
  casino: CasinoState;
  navigation: NavigationState;
  payments: PaymentsState;
  contentful: ContentfulState;
  settings: SettingsState;
  store: StoreState;
  bonus: BonusStoreState;
  message: MessageState;
  rewards: UserRewardState;
  cashback: CashbackState;
  journey: UserJourneyState;
  popup: PopupState;
}

const rootReducer = combineReducers({
  user: userReducer,
  casino: casinoReducer,
  navigation: navigationReducer,
  payments: paymentsReducer,
  contentful: contentfulReducer,
  settings: settingsReducer,
  store: storeReducer,
  bonus: bonusReducer,
  rewards: userRewardReducer,
  cashback: cashbackReducer,
  message: messageReducer,
  journey: userJourneyReducer,
  popup: popupReducer,
});

export function configureStore() {
  const middlewares = [thunk];
  const composedEnhancers = composeWithDevTools({
    trace: true, // Enable tracing of action calls
  })(applyMiddleware(...middlewares));
  const store = createStore(rootReducer, import.meta.env.DEV ? composedEnhancers : applyMiddleware(...middlewares));
  return store;
}

// NS-1864: Lazy singleton store so non-React code (e.g. load.tsx boot-time
// refresh) can dispatch into Redux without going through a component prop.
// Lazy instantiation matters for tests that mock reducer dependencies — the
// store is only created when first accessed by the runtime, not on import.
let storeSingleton: ReturnType<typeof configureStore> | undefined;
export function getStore() {
  if (!storeSingleton) {
    storeSingleton = configureStore();
  }
  return storeSingleton;
}

export const useAppSelector: TypedUseSelectorHook<AppState> = useSelector;
export type AppDispatch = ThunkDispatch<AppState, undefined, AnyAction>;
export const useAppDispatch = () => useDispatch<AppDispatch>();
