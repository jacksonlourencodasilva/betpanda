import { PATH } from "../../../../../onboardingpage/modalview/UserModalController";
import { PARAM_USER_UID } from "../../../../../onboardingpage/modalview/modals/PublicProfileModal";
import type { MessageHandler } from "../widgetMessages";

/**
 * Opens the public profile modal for the player identified by `userUid`.
 * Navigates by pushing URL search params that UserModalController reads.
 */
export const openPublicProfileHandler: MessageHandler = (data, history) => {
  const { userUid } = data;
  const trimmedUserUid = typeof userUid === "string" ? userUid.trim() : "";
  if (!trimmedUserUid) return;
  const params = new URLSearchParams(history.location.search);
  params.set("type", PATH.PUBLIC_PROFILE);
  params.set(PARAM_USER_UID, trimmedUserUid);
  history.push({ search: params.toString() });
};
