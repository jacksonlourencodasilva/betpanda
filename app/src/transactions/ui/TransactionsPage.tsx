import React from "react";
import { useSelector } from "react-redux";
import { Route } from "react-router";
import { CurrencyIcon } from "../../core/ui/molecules/CurrencyIcon/CurrencyIcon";
import { t } from "../../i18n";
import { selectTransactionSettings } from "../../selectors/settings-selectors";
import { getActiveCurrency } from "../../selectors/user-selectors";
import { ContentTabLink, ContentTabs } from "../../ui/AccountUI";
import CasinoTransactions from "./CasinoTransactions";
import OtherTransactions from "./OtherTransactions";
import PokerTransactions from "./PokerTransactions";
import SportsbookTransactions from "./SportsbookTransactions";
import WalletTransactions from "./WalletTransactions";
import "./styles/TransactionPage.scss";

export default function TransactionsPage() {
  const settings = useSelector(selectTransactionSettings);
  const activeCurrency = useSelector(getActiveCurrency);

  return (
    <div className="transaction-page__container">
      <div className="transaction-content-wrapper">
        <div className="currency-info-banner">
          <div className="currency-info-main">
            {t("transactions.showing_for")}{" "}
            <CurrencyIcon
              code={activeCurrency?.code || ""}
              data-testid="transactions-page-currency-icon"
            />{" "}
            {activeCurrency?.name}
          </div>
          <div className="currency-hint">{t("transactions.change_currency_hint")}</div>
        </div>
        <div className="tp-tableContainer transactions">
          <ContentTabs>
            <ContentTabLink
              to={"/account/transactions/wallet"}
              exact
            >
              {t("transactions.wallet")}
            </ContentTabLink>
            {settings?.pokerEnabled && (
              <ContentTabLink
                to={"/account/transactions/poker"}
                exact
              >
                {t("transactions.poker")}
              </ContentTabLink>
            )}
            {settings?.casinoEnabled && (
              <ContentTabLink
                to={"/account/transactions/casino"}
                exact
              >
                {t("transactions.casino")}
              </ContentTabLink>
            )}
            {settings?.sportsbookEnabled && (
              <ContentTabLink
                to={"/account/transactions/sports"}
                exact
              >
                {t("transactions.sportsbook")}
              </ContentTabLink>
            )}
            {settings?.racingEnabled && (
              <ContentTabLink
                to={"/account/transactions/racing"}
                exact
              >
                {t("transactions.racing")}
              </ContentTabLink>
            )}
            <ContentTabLink
              to={"/account/transactions/other"}
              exact
            >
              {t("transactions.other")}
            </ContentTabLink>
          </ContentTabs>
          <Route
            path={"/account/transactions/wallet"}
            component={WalletTransactions}
          />
          <Route
            path={"/account/transactions/poker"}
            component={PokerTransactions}
          />
          <Route
            path={"/account/transactions/casino"}
            component={CasinoTransactions}
          />
          <Route
            path={"/account/transactions/sports"}
            component={SportsbookTransactions}
          />
          <Route
            path={"/account/transactions/other"}
            component={OtherTransactions}
          />
        </div>
      </div>
    </div>
  );
}
