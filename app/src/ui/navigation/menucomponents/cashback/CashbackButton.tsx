import React, { useState } from "react";
import { Icon } from "../../../../core/ui/atoms/Icon/Icon";
import { Tooltip } from "../../../../core/ui/atoms/Tooltip/Tooltip";
import { t } from "../../../../i18n";
import { AppState, useAppSelector } from "../../../../RootReducer";
import { getCurrencyDefinitionByCode } from "../../../../selectors/settings-selectors";
import CurrencyFormatter from "../../../../utils/CurrencyFormatter";

interface CashbackButtonProps {
  amount: number;
  currencyCode: string;
}

/**
 * Cashback button for displaying cashback amount or message of no amount (reveal-on-click, one-way)
 */
export default function CashbackButton(props: CashbackButtonProps): React.ReactElement {
  const [showAmount, setshowAmount] = useState<boolean>(false);
  const currency = useAppSelector((app: AppState) => getCurrencyDefinitionByCode(app, props.currencyCode));
  const hasAmount = props.amount > 0;

  const showAmountWhenClicked = () => hasAmount && setshowAmount(true);

  const formattedAmount = CurrencyFormatter.formatWithSymbolExact(currency, props.amount);

  return (
    <button
      onClick={showAmountWhenClicked}
      className={`btn cashback-btn ${showAmount ? "display-amount" : "hide-amount"} ${hasAmount ? "enabled" : "disabled"}`}
    >
      {buttonContent({ formattedAmount, hasAmount, showAmount })}
    </button>
  );
}

interface ButtonContentProps {
  formattedAmount: string;
  hasAmount: boolean;
  showAmount: boolean;
}

const buttonContent = ({ formattedAmount, hasAmount, showAmount }: ButtonContentProps): React.ReactNode => {
  if (hasAmount && showAmount) {
    return (
      <div className="cashback-amount-info">
        <div className="cashback-amount">{formattedAmount}*</div>
        <div className="cashback-tooltip-container">
          <Tooltip
            tooltipId="cashback-info-tooltip"
            portal
            content={
              <>
                {t("cashback.cashbackTooltipOne", undefined, "Your accrued cashback for this cycle.")}
                <br />
                {t("cashback.cashbackTooltipTwo", undefined, "It pays out automatically when the timer ends.")}
              </>
            }
          >
            <span
              className="cashback-info-anchor"
              role="button"
              tabIndex={0}
              aria-label={t("cashback.cashbackInfoTooltipLabel", undefined, "About cashback")}
              data-testid="cashback-info-trigger"
            >
              <Icon
                name="info"
                size={14}
              />
            </span>
          </Tooltip>
        </div>
      </div>
    );
  }
  if (hasAmount && !showAmount) {
    return t("cashback.cashbackButton.showAmount", undefined, "Show cashback");
  }
  if (!hasAmount) {
    return t("cashback.cashbackButton.noAmount", undefined, "No cashback yet");
  }
  return null;
};
