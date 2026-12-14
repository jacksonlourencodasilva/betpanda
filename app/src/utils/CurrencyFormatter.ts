import Big from "big.js";
import { CurrencyDefinition } from "../http/protocol";

export default class CurrencyFormatter {
  static currencyCode: string;
  static decimals: number;

  static format(amount: Big, currencyCode: string, decimals: number): string {
    if (currencyCode == "USD") {
      return "$" + amount.toFixed(decimals);
    } else if (currencyCode == "EUR") {
      return "€" + amount.toFixed(decimals);
    } else {
      return currencyCode + " " + amount.toFixed(decimals);
    }
  }

  // Rounds and pads to exactly `currency.fractionalDigits` (e.g. EUR 0.0345 -> "€0.03").
  static formatWithSymbol(
    currency?: CurrencyDefinition,
    amount?: Big | number,
    options: {
      skipPostfixSymbol?: boolean;
      skipPrefixSymbol?: boolean;
    } = {},
  ): string {
    if (typeof amount == "undefined") {
      return "";
    }
    let finalAmount;
    if (typeof amount == "number") {
      finalAmount = new Big(amount);
    } else {
      finalAmount = amount;
    }
    if (currency != undefined) {
      let postfixSymbol = currency.postfixSymbol;
      if (options.skipPostfixSymbol) {
        postfixSymbol = undefined;
      }
      const prefix = options.skipPrefixSymbol ? "" : currency.prefixSymbol != undefined ? currency.prefixSymbol : "";
      return `${prefix}${finalAmount.toFixed(currency.fractionalDigits)}${postfixSymbol != undefined ? postfixSymbol : ""}`;
    }

    return "";
  }
  // Pads to `currency.fractionalDigits` as a minimum but never rounds (e.g. EUR 0.0345 -> "€0.0345"). Use when precision must be preserved.
  static formatWithSymbolExact(currency?: CurrencyDefinition, amount?: Big | number, skipPostfixSymbol?: boolean): string {
    if (typeof amount == "undefined") {
      return "";
    }
    const finalAmount = typeof amount == "number" ? new Big(amount) : amount;
    if (currency == undefined) {
      return "";
    }
    const postfixSymbol = skipPostfixSymbol === true ? undefined : currency.postfixSymbol;
    const minDecimals = currency.fractionalDigits ?? 0;
    const natural = finalAmount.toFixed();
    const dotIndex = natural.indexOf(".");
    const currentDecimals = dotIndex === -1 ? 0 : natural.length - dotIndex - 1;
    let amountStr = natural;
    if (currentDecimals < minDecimals) {
      const padding = "0".repeat(minDecimals - currentDecimals);
      amountStr = dotIndex === -1 ? `${natural}.${padding}` : `${natural}${padding}`;
    }
    return `${currency.prefixSymbol != undefined ? currency.prefixSymbol : ""}${amountStr}${postfixSymbol != undefined ? postfixSymbol : ""}`;
  }

  // TODO (NS-1625 follow-up): shares decimal-padding logic with formatWithSymbolExact above -
  // consolidate so the two can't drift (have formatWithSymbolExact delegate here, then add the symbol).
  // Pads to `currency.fractionalDigits` as a minimum but never rounds (e.g. EUR 0.0345 -> "0.0345"). Use when precision must be preserved.
  static formatAmountExact(currency?: CurrencyDefinition, amount?: Big | number): string {
    if (amount == null || currency == null) {
      return "";
    }
    const value = typeof amount === "number" ? new Big(amount) : amount;
    const minDecimals = currency.fractionalDigits ?? 0;
    const currentDecimals = value.toFixed().split(".")[1]?.length ?? 0;
    return value.toFixed(Math.max(currentDecimals, minDecimals));
  }

  static jackpotFormat(currency?: CurrencyDefinition, amount?: Big | number): string {
    if (typeof amount == "undefined") {
      return "";
    }
    let finalAmount;
    if (typeof amount == "number") {
      finalAmount = new Big(amount);
    } else {
      finalAmount = amount;
    }
    if (currency != undefined) {
      let amountStr = finalAmount.toFixed(0);
      const thousands = /\B(?=(\d{3})+(?!\d))/g;
      amountStr = amountStr.replaceAll(thousands, " ");
      return `${currency.prefixSymbol != undefined ? currency.prefixSymbol : ""}${amountStr}${currency.postfixSymbol != undefined ? currency.postfixSymbol : ""}`;
    }

    return "";
  }

  static currencySymbol(currencyCode: string | undefined) {
    if (currencyCode == "USD") {
      return "$";
    } else if (currencyCode == "EUR") {
      return "€";
    } else if (currencyCode == "mBTC") {
      return "m₿";
    } else if (currencyCode == "uBTC") {
      return "u₿";
    } else {
      return currencyCode;
    }
  }
}
