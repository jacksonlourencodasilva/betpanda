import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { fetchCasinoGamesByBonus } from "../../bonus/BonusActions";
import { useAppDispatch } from "../../RootReducer";
import { setIsFilterActiveBonusGames, setSelectedBonusOfferConfigId } from "../CasinoActions";
import { getIsFilterActiveBonusGames, getSelectedBonusOfferConfigId } from "../../selectors/casino-selectors";
import { getHasActiveCasinoBonus } from "../../selectors/user-selectors";
import { getBonusConfigId } from "../../selectors/bonus-selectors";

// Resolves which bonus — active, or merely offered and navigated in from a "Go to bonus games" CTA —
// governs the casino's bonus-games view, and keeps that view consistent as the player claims a bonus
// or leaves the casino. Purely a set of effects; the casino renders nothing from these values, so the
// hook returns void.
export const useCasinoBonusContext = () => {
  const dispatch = useAppDispatch();
  const activeBonusConfigId = useSelector(getBonusConfigId);
  const selectedBonusOfferConfigId = useSelector(getSelectedBonusOfferConfigId);
  const isFilterActiveBonusGames = useSelector(getIsFilterActiveBonusGames);
  const hasActiveCasinoBonus = useSelector(getHasActiveCasinoBonus);
  const hasActiveBonus = Boolean(hasActiveCasinoBonus);
  // An offered (not-yet-active) bonus has no active config id, so the offer the player
  // navigated in from is what lets the casino resolve its games before the bonus is claimed.
  const bonusConfigId = activeBonusConfigId ?? selectedBonusOfferConfigId;
  // The same "a bonus is in play" signal the toggle renders on (both read the user slice, not the
  // bonus slice that a background active-bonus refresh transiently empties), so the reset below
  // cannot flip an active player's filter off mid-refresh.
  const hasBonusContext = hasActiveBonus || selectedBonusOfferConfigId != null;
  // Holds the offer context for the leave-casino cleanup so it reads the values at unmount, not the
  // ones captured when its effect first ran. Synced in an effect (never during render) so a discarded
  // concurrent render cannot leave a stale value behind.
  const offerContextRef = useRef({ hasSelectedOffer: false, hasActiveBonus: false });
  useEffect(() => {
    offerContextRef.current = { hasSelectedOffer: selectedBonusOfferConfigId != null, hasActiveBonus };
  }, [selectedBonusOfferConfigId, hasActiveBonus]);

  useEffect(() => {
    // Guarded here too, not only inside the thunk: with no bonus in play we dispatch nothing,
    // rather than a thunk that immediately early-returns on a null id.
    if (bonusConfigId != null) {
      dispatch(fetchCasinoGamesByBonus(bonusConfigId));
    }
  }, [bonusConfigId, dispatch]);

  useEffect(() => {
    // No bonus in play — drop a filter flag a prior "Go to bonus games" click (or an active bonus
    // that has since gone away) left on, so the casino cannot land on an empty bonus-games view
    // with no bonus context. Gated on hasBonusContext, not bonusConfigId, so a background refresh
    // that briefly empties the bonus slice does not flip an active player's filter off.
    if (!hasBonusContext && isFilterActiveBonusGames) {
      dispatch(setIsFilterActiveBonusGames(false));
    }
  }, [hasBonusContext, isFilterActiveBonusGames, dispatch]);

  useEffect(() => {
    return () => {
      // Leaving the casino drops the offered-bonus context a "Go to bonus games" click set up, so a
      // later casino visit that arrives without the CTA cannot stay filtered to — or land on the
      // empty view of — a stale offer.
      const { hasSelectedOffer, hasActiveBonus } = offerContextRef.current;
      if (!hasSelectedOffer) {
        return;
      }
      dispatch(setSelectedBonusOfferConfigId(undefined));
      // An active bonus's toggle is the player's own choice and survives leaving the casino; only a
      // filter that an offer alone turned on is cleared here.
      if (!hasActiveBonus) {
        dispatch(setIsFilterActiveBonusGames(false));
      }
    };
  }, [dispatch]);
};
