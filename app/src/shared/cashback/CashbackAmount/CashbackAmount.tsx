import Big from "big.js";
import { CurrencyDefinition } from "@/http/protocol";
import CurrencyFormatter from "@/utils/CurrencyFormatter";
import { CurrencyIcon } from "@/core/ui/molecules/CurrencyIcon/CurrencyIcon";
import "./CashbackAmount.scss";

interface CashbackAmountProps {
  currency?: CurrencyDefinition;
  amount?: Big | number;
}

export const CashbackAmount = ({ currency, amount }: CashbackAmountProps): JSX.Element => (
  <div className="cashback-amount-row">
    <span className="cashback-amount">{CurrencyFormatter.formatAmountExact(currency, amount ?? 0)}</span>
    <CurrencyIcon code={currency?.code?.toLowerCase()} />
  </div>
);
