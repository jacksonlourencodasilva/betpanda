import React from "react";
import { Link } from "react-router-dom";
import { setIsFilterActiveBonusGames, setSelectedBonusOfferConfigId } from "../casino/CasinoActions";
import { t } from "../i18n";
import { useAppDispatch } from "../RootReducer";

interface ActiveBonusLinkProps {
  children?: React.ReactNode;
  bonusConfigId?: number;
}

const ActiveBonusLink: React.FC<ActiveBonusLinkProps> = ({ children, bonusConfigId }) => {
  const dispatch = useAppDispatch();

  const onClick = () => {
    // Carry the offer's identity to the casino so it can show this offer's games
    // even before the bonus is claimed; the casino otherwise only knows the active bonus.
    dispatch(setSelectedBonusOfferConfigId(bonusConfigId));
    dispatch(setIsFilterActiveBonusGames(true));
  };

  return (
    <Link
      to="/casino"
      onClick={onClick}
    >
      {children || t("bonus.terms.go-to-bonus")}
    </Link>
  );
};

export default ActiveBonusLink;
