import { Icon } from "@/core/ui/atoms/Icon/Icon";
import { t } from "@/i18n";
import "./CashbackLockedAffordance.scss";

interface CashbackLockedAffordanceProps {
  translationKey: string;
  requiredLevel?: number;
}

export const CashbackLockedAffordance = ({ translationKey, requiredLevel }: CashbackLockedAffordanceProps): JSX.Element => (
  <span className="cashback-locked-affordance">
    <Icon
      name="lock"
      size={14}
      className="cashback-locked-affordance__icon"
    />
    <span className="cashback-locked-affordance__text">{t(translationKey, { requiredLevel: requiredLevel ?? "" }, "Requires VIP {{requiredLevel}}")}</span>
  </span>
);
