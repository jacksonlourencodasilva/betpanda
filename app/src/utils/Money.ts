import { Big } from "big.js";
import { AccountBalance, Money, TransferLimit } from "../http/protocol";

export function toMoneyString(m?: Money, includeCurrency?: boolean) {
  if (!m || !m.amount) {
    return "-";
  }
  return new Big(m.amount).toFixed(m.fractionalDigits) + (includeCurrency ? " " + m.currencyCode : "");
}

export function withdrawAmountValidCheck(
  balances: AccountBalance[],
  currencyCode: string,
  transferLimits: TransferLimit[],
): { minWithdrawValid: boolean; maxWithdrawValid: boolean; message: Big } {
  const amountValidResult = {
    minWithdrawValid: true,
    maxWithdrawValid: true,
    message: new Big(0),
  };

  const tl =
    transferLimits &&
    transferLimits.filter((tl: TransferLimit) => {
      if (tl.currency == currencyCode) {
        return tl;
      }
    });
  const transferLimit: TransferLimit = tl ? tl[0] : {};

  if (balances) {
    const balance: AccountBalance | undefined = balances.find((balance) => balance.balance?.currencyCode === currencyCode);

    if (balance && balance.balance && transferLimit != undefined) {
      if (balance.balance.amount !== undefined) {
        const minWithdraw = transferLimit.minWithdrawAmount && Big(transferLimit.minWithdrawAmount);
        let balanceAmount: Big = new Big(0);
        balances.filter((balance) => {
          if (balance.balance && balance.balance.amount && balance.balance.currencyCode == currencyCode) {
            balanceAmount = Big(balance.balance.amount);
          }
        });
        if (minWithdraw) {
          if (balanceAmount.lt(minWithdraw)) {
            amountValidResult.message = minWithdraw;
            amountValidResult.minWithdrawValid = false;
          }
        }
      }
    }
  }

  return amountValidResult;
}
