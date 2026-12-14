import { CashbackType } from "@/http/protocol";

// Type decides the copy so a cashback item never renders "rakeback" wording (and vice versa).
export const namespaceFor = (type: CashbackType | undefined): string => (type === CashbackType.CASHBACK ? "rewards.cashback" : "rewards.rakeback");

export const nounFor = (type: CashbackType | undefined): string => (type === CashbackType.CASHBACK ? "cashback" : "rakeback");

export const capitalizedNounFor = (type: CashbackType | undefined): string => {
  const noun = nounFor(type);
  return noun.charAt(0).toUpperCase() + noun.slice(1);
};
