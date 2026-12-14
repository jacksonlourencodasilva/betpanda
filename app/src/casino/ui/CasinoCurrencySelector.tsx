import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { hasFiatExchangeAmount, toFiatAmount, getCurrencyAmount } from "../../currency/currency-utils";
import { Currency, CurrencyDefinition } from "../../http/protocol";
import { t } from "../../i18n";
import DropdownArrow from "../../layout/DropdownArrow";
import Loader from "../../layout/Loader";
import { AppState } from "../../RootReducer";
import { getActiveCurrency, getVisibleCurrencies } from "../../selectors/user-selectors";
import { fetchBalance, setActiveCurrency, showBalanceDropdown } from "../../user/UserActions";
import "./CasinoCurrencySelector.scss";
import CurrencyFormatter from "../../utils/CurrencyFormatter";
import Big from "big.js";
import { getCurrencyDefinitions, getPreferredFiatExchange, showFiatValue } from "../../selectors/settings-selectors";
import { BrandLink } from "../../ui/buttons/buttons";
import { setToLastBalanceUpdateFrequency, startBalanceUpdate } from "../../settings/SettingsActions";
import { Checkbox } from "../../ui/notifications/NotificationsComponent";
import DepositButton from "../../core/ui/molecules/DepositButton/DepositButton";
import { CurrencyIcon } from "../../core/ui/molecules/CurrencyIcon/CurrencyIcon";

export const CasinoCurrencySelector = () => {
  const dispatch = useDispatch();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const initialBalanceFetched = useSelector((app: AppState) => app.user.initialBalanceFetched);
  const active = useSelector((app: AppState) => getActiveCurrency(app));
  const showBalance = useSelector((app: AppState) => app.user.showBalance);
  const currencies = useSelector((app: AppState) => getVisibleCurrencies(app));
  const hasSingleCurrency: boolean = currencies.length < 2;
  const displayDropDown = currencies.length > 0;
  const balances = useSelector((app: AppState) => app.user.balances);
  const [isOpen, setIsOpen] = useState(false);
  const [hasScroll, setHasScroll] = useState(false);
  const showFiat = useSelector((app: AppState) => showFiatValue(app));
  const currencyDefinitions = useSelector((app: AppState) => getCurrencyDefinitions(app));
  const preferredExchangeCurrency = useSelector((app: AppState) => getPreferredFiatExchange(app));

  const storedValue = localStorage.getItem("hideSmallAmounts") === "true";
  const [hideSmallAmounts, setHideSmallAmounts] = useState<boolean>(storedValue);

  const handleToggle = () => {
    const newValue = !hideSmallAmounts;
    setHideSmallAmounts(newValue);
    localStorage.setItem("hideSmallAmounts", String(newValue));
  };

  const handleClickOutside = (e: Event) => {
    if (!e.target || wrapperRef?.current?.contains(e.target as Node)) {
      return;
    }
    setIsOpen(false);
    dispatch(showBalanceDropdown(false));
  };

  const resize = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchBalance(false, false, [], false) as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(startBalanceUpdate() as any);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(setToLastBalanceUpdateFrequency() as any);
    }
  }, [isOpen, dispatch]);

  const onClick = (code: string) => {
    // Create a custom event
    const changeCurrencyEvent = new CustomEvent("changeCurrencyEvent", {
      detail: { currency: code }, // Additional data can be passed in detail
    });
    // Dispatch the event
    document.dispatchEvent(changeCurrencyEvent);
    dispatch(setActiveCurrency(code));
    setIsOpen(false);
    dispatch(showBalanceDropdown(false));
  };

  const getBalance = (currency: string): number => {
    let activeBalance = 0;
    if (balances && balances.length > 0) {
      balances.map((balance) => {
        if (balance.balance?.currencyCode == currency) {
          activeBalance = balance.balance?.amount ?? 0;
        }
      });
    }
    return activeBalance;
  };

  const format = (currency?: Currency, initialBalanceFetched?: boolean, { skipPrefixSymbol }: { skipPrefixSymbol?: boolean } = {}): string | JSX.Element => {
    if (!initialBalanceFetched || !currency || !currency.code || balances.length === 0) {
      return (
        <div className="balance-loader-container">
          <Loader />
        </div>
      );
    }
    return CurrencyFormatter.formatWithSymbol(currency, Big(getBalance(currency.code)), { skipPostfixSymbol: true, skipPrefixSymbol });
  };

  const balanceToFiatAmount = (code: string, fiatCode: string) => {
    const balance = getBalance(code);
    return toFiatAmount(code, balance, fiatCode, currencyDefinitions);
  };

  let hasExchange = "";
  const hasFiat = active?.code && hasFiatExchangeAmount(active?.code, preferredExchangeCurrency, currencyDefinitions);
  if (hasFiat) {
    hasExchange = "has-exchange";
  }

  const filteredCurrencies = currencies.filter((currency: CurrencyDefinition) => {
    if (hideSmallAmounts) {
      const balance = balances.find((b) => b.balance?.currencyCode === currency.code);

      if (!balance) {
        // if balance is not found for the currency, filter out the currency
        return false;
      }

      const isActiveCurrency = active?.code === currency.code;
      if (isActiveCurrency) {
        // always show active currency
        return true;
      }

      const currencyAmount = getCurrencyAmount(currency, balance, "EUR", currencyDefinitions);

      switch (currencyAmount.type) {
        case "crypto":
          // crypto, compare euroValue
          return currencyAmount.euroAmount?.cmp(new Big(1)) === 1;

        case "fiat":
          // fiat, compare the fiat amount
          return currencyAmount.amount > 1;

        default:
          return false;
      }
    }
    return true;
  });

  // Put active currency at the top
  if (active) {
    const activeIndex = filteredCurrencies.findIndex((c) => c.code === active.code);

    if (activeIndex > 0) {
      // Ensure the currency exists and isn't already at the top
      const [activeCurrency] = filteredCurrencies.splice(activeIndex, 1); // Remove the active currency
      filteredCurrencies.unshift(activeCurrency); // Move it to the top
    }
  }

  useLayoutEffect(() => {
    if (isOpen && listRef.current) {
      const listElement = listRef.current;
      setHasScroll(listElement.scrollHeight > listElement.clientHeight);
    } else {
      setHasScroll(false);
    }
  }, [isOpen, filteredCurrencies]);

  // Prevent click propagation from dropdown content to avoid closing
  const handleDropdownClick = (e: React.MouseEvent) => {
    scrollToTop();
    e.stopPropagation();
  };

  const handleBalancesClick = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchBalance(false, false, [], false) as any);
    setIsOpen(false);
    dispatch(showBalanceDropdown(false));
  };

  const scrollToTop = () => {
    const listElement = listRef.current;
    listElement?.scrollTo(0, 0);
  };

  return (
    <div
      className="currency-selector-container"
      ref={wrapperRef}
    >
      <div
        className={`currency-selector ${showBalance} ${hasExchange}`}
        id="currency-selector-button"
        onClick={() => {
          scrollToTop();
          setIsOpen(!isOpen);
          dispatch(showBalanceDropdown(!isOpen));
        }}
      >
        {showBalance ? (
          <span className="balance">
            {(!showFiat || !hasFiat) && (
              <span className={"balance-with-crypto-symbol"}>
                {format(active, initialBalanceFetched, { skipPrefixSymbol: true })}
                {initialBalanceFetched && balances.length > 0 && active?.code && <CurrencyIcon code={active.code} />}
              </span>
            )}
            {showFiat && hasFiat && active?.code && (
              <span className={"balance-with-crypto-symbol"}>
                {balanceToFiatAmount(active.code, preferredExchangeCurrency)}
                <CurrencyIcon code={active.code} />
              </span>
            )}
          </span>
        ) : (
          ""
        )}
        {!showBalance && (
          <span className="balance">
            {active?.code && (
              <CurrencyIcon
                code={active.code}
                aria-label={active.code}
              />
            )}
          </span>
        )}
        {displayDropDown && (
          <DropdownArrow
            className="currency-arrow"
            showDropdown={isOpen}
            data-testid="currency-selector-arrow"
          />
        )}
        {displayDropDown && (
          <div
            className={isOpen ? `currency-selector-dropdown show` : "currency-selector-dropdown"}
            id={"currencyDropdown"}
            onClick={handleDropdownClick}
          >
            <div className={`currency-dropdown-wrapper`}>
              <div
                ref={listRef}
                className={"currency-list-currencies " + (hasScroll ? "scroll" : "")}
              >
                {filteredCurrencies?.map((c: CurrencyDefinition) => (
                  <div
                    className={`currency-list-container ${c.code == active?.code ? "active" : ""}`}
                    onClick={() => c && c.code && onClick(c.code)}
                    key={c.code}
                  >
                    <div className={`currency-selector-list`}>
                      <div className={"currency-icon-container hide-in-context"}>
                        <i className={"currency-icon currency-icon-" + c.code?.toLowerCase()} />
                      </div>
                      <div className={"currency-name"}>{c.name}</div>
                      <div
                        className={
                          "currency-balance " + (c.code && hasFiatExchangeAmount(c.code, preferredExchangeCurrency, currencyDefinitions) ? "has-exchange" : "")
                        }
                      >
                        <span className={"original-balance"}>{c && format(c, initialBalanceFetched)}</span>
                        {c.code && hasFiatExchangeAmount(c.code, preferredExchangeCurrency, currencyDefinitions) && (
                          <span className={"exchange"}>{balanceToFiatAmount(c.code, preferredExchangeCurrency)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="currency-list-container button">
                <div className="currency-selector-list button-container">
                  <BrandLink
                    className={"btn btn-primary small"}
                    to={"/account/balances"}
                    onClick={handleBalancesClick}
                  >
                    {t("balances-page.balance-button")}
                  </BrandLink>
                  {hasSingleCurrency ? (
                    <DepositButton
                      className="btn btn-cta small"
                      data-testid="casino-currency-selector-deposit-button"
                    />
                  ) : (
                    <div className={"checkbox-wrapper"}>
                      <span className={"checkbox-label"}>{t("menu.hide-small-amounts")}</span>
                      <Checkbox
                        checked={hideSmallAmounts}
                        onChange={handleToggle}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default CasinoCurrencySelector;
