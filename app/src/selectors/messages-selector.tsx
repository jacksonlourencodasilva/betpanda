import { createSelector } from "reselect";
import { AppState } from "../RootReducer";
export const getRewards = (state: AppState) => state.rewards.rewards;
export const getMessages = (state: AppState) => state.message?.messages;
export const getMessageNotificationUnreadCount = (state: AppState) => state.message?.unread ?? 0;
export const getBonusOffers = (state: AppState) => state.bonus.offers;
export const getLastSeenBonusOffer = (state: AppState) => state.bonus.lastSeenBonusOffer;
export const getHasFetchedLastSeenBonusOffer = (state: AppState) => state.bonus.hasFetchedLastSeenBonusOffer;
export const getUnreadNotificationsCount = createSelector(
  [getBonusOffers, getLastSeenBonusOffer, getHasFetchedLastSeenBonusOffer, getRewards, getMessageNotificationUnreadCount],
  (offers, lastSeenBonusOffer, done, rewards, notificationCount) => {
    let offerCount = 0;
    if (done) {
      offerCount = offers?.filter((o) => (o?.id ?? 0) > lastSeenBonusOffer).length ?? 0;
    }
    const nrOfRewards = rewards.filter((r) => !r.messageRead).length;
    return offerCount + notificationCount + nrOfRewards;
  },
);

export const getUnseenBonusOffers = createSelector(
  [getBonusOffers, getLastSeenBonusOffer, getHasFetchedLastSeenBonusOffer],
  (offers, lastSeenBonusOffer, done) => {
    const offerCount: number = offers?.filter((o) => (o?.id ?? 0) > lastSeenBonusOffer).length ?? 0;
    return done ? offerCount : 0;
  },
);

export const getUnseenRewards = createSelector([getRewards], (rewards) => {
  return rewards.filter((r) => !r.messageRead).length;
});

export const getMessagesStatus = (state: AppState) => state.message?.status;
export const getMessagesHasMore = (state: AppState) => state.message?.hasMore;
export const getMessagesCurrentOffset = (state: AppState) => state.message?.currentOffset;
