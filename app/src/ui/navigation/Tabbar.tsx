import classNames from "classnames";
import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { t } from "../../i18n";
import { showCashier } from "../../payments/DepositActions";
import { CashierSection } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import { getOnrampCurrency } from "../../selectors/payments-selectors";
import { getIsGlifeAndEmbedded } from "../../selectors/shared-selectors";
import "./styles/Tabbar.scss";

interface TabProps {
  /** Indicates if this tab is currently active */
  active: boolean;
  /** Handler invoked when the tab is clicked; omitted when disabled */
  onClick?: () => void;
  /** Display text for the tab */
  name: string;
  /** Whether the tab is disabled */
  disabled?: boolean;
}

const Tab: React.FC<TabProps> = ({ active, onClick, name, disabled = false }) => (
  <li
    className={classNames("nav-item", { active, disabled })}
    role="tab"
    aria-selected={active}
    aria-disabled={disabled}
    onClick={disabled ? undefined : onClick}
    aria-label={name}
    tabIndex={active ? 0 : -1}
  >
    <span className={classNames("nav-link", { active })}>{name}</span>
  </li>
);

interface TabBarProps {
  /** If true, renders placeholder tabs instead of interactive ones */
  loading?: boolean;
}

const TabBar: React.FC<TabBarProps> = ({ loading = false }) => {
  const dispatch = useDispatch();
  const isGlifeAndEmbedded = useSelector(getIsGlifeAndEmbedded);

  // Dynamic labels to respond to locale changes
  const depositLabel = isGlifeAndEmbedded ? t("glife.deposit.label") : t("cashier.depositButton", undefined, "Deposit");
  const withdrawLabel = isGlifeAndEmbedded ? t("glife.withdraw.label") : t("global.withdrawButton");
  const buyCryptoLabel = t("payments.buy-crypto");
  const tipLabel = t("global.tipButton");

  // Select only needed state slices
  const tippingEnabled = useSelector((state: AppState) => state.settings.settings?.tippingEnabled);
  const activeTab = useSelector((state: AppState) => state.payments.cashier.section);
  const onrampCurrency = useSelector(getOnrampCurrency);

  function handleShow(section: CashierSection) {
    if (activeTab !== section) dispatch(showCashier(true, section));
  }

  const onDepositClick = () => handleShow(CashierSection.DEPOSIT);
  const onWithdrawClick = () => handleShow(CashierSection.WITHDRAW);
  const onBuyCryptoClick = () => handleShow(CashierSection.BUY_CRYPTO);
  const onTipClick = () => handleShow(CashierSection.TIP);

  const tabs = [
    { key: CashierSection.DEPOSIT, name: depositLabel, onClick: onDepositClick },
    { key: CashierSection.WITHDRAW, name: withdrawLabel, onClick: onWithdrawClick },
    ...(onrampCurrency ? [{ key: CashierSection.BUY_CRYPTO, name: buyCryptoLabel, onClick: onBuyCryptoClick }] : []),
    ...(tippingEnabled ? [{ key: CashierSection.TIP, name: tipLabel, onClick: onTipClick }] : []),
  ];

  const renderTabs = (enabled: boolean) => (
    <ul
      className="nav nav-tabs cashier-popup row"
      role="tablist"
    >
      {tabs.map(({ key, name, onClick }) => (
        <Tab
          key={key}
          active={enabled && activeTab === key}
          onClick={onClick}
          name={name}
          disabled={!enabled}
        />
      ))}
    </ul>
  );

  return <div className="tabbar-container">{renderTabs(!loading)}</div>;
};

export default TabBar;
