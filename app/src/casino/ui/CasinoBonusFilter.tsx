import React from "react";
import { t } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { getAllCasinoBonusGameIds } from "../../selectors/bonus-selectors";
import { getIsFilterActiveBonusGames, getSelectedBonusOfferConfigId } from "../../selectors/casino-selectors";
import { getHasActiveCasinoBonus } from "../../selectors/user-selectors";
import { BonusCheckbox } from "../../ui/notifications/NotificationsComponent";
import { setIsFilterActiveBonusGames } from "../CasinoActions";

function CasinoBonusFilter() {
  const dispatch = useAppDispatch();
  const hasActiveCasinoBonus = useAppSelector(getHasActiveCasinoBonus);
  const allCasinoBonusGameIds = useAppSelector(getAllCasinoBonusGameIds);
  const isFilterActiveBonusGames = useAppSelector(getIsFilterActiveBonusGames);
  const hasSelectedBonusOffer = useAppSelector(getSelectedBonusOfferConfigId) != null;

  // Offered bonuses have no active-bonus flag but still carry games to show.
  const showFilterActiveBonusGames = (hasActiveCasinoBonus || hasSelectedBonusOffer) && allCasinoBonusGameIds.length > 0;

  if (!showFilterActiveBonusGames) return null;

  return (
    <div className={"container categories-container categories-container--bonus-filter"}>
      <div className={"bonus-filter-container"}>
        <div className={"row"}>
          <div className={"col-12"}>
            <div className={"bonus-casino-filter"}>
              <div className={"left-content"}>
                <span className={"casino-bonus-title"}>{t("casino.filter.show-bonus-games")}</span>
                <span className={"casino-bonus-description"}>{t("casino.filter.show-bonus-games-description")}</span>
              </div>
              <div className={"right-content"}>
                <BonusCheckbox
                  checked={isFilterActiveBonusGames}
                  onChange={(checked: boolean) => {
                    dispatch(setIsFilterActiveBonusGames(checked));
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CasinoBonusFilter;
