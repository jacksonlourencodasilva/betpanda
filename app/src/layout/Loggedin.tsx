import React from "react";
import "./styles/Loggedin.scss";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import CasinoCurrencySelector from "../casino/ui/CasinoCurrencySelector";
import { fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { AccountBalance, CurrencyDefinition, Settings } from "../http/protocol";
import { fetchMessages } from "../messages/MessageActions";
import { toggleShowUserNavigation } from "../navigation/NavigationActions";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import { getUnreadNotificationsCount } from "../selectors/messages-selector";
import { getUserCurrencies } from "../selectors/user-selectors";
import { Menu } from "../ui/navigation/Menu";
import { WIDGET_SLOT_IDS } from "../core/ui/organisms/Widget/widgetSlotIds";
import { WidgetSlot } from "../core/ui/organisms/Widget/WidgetSlot";
import DepositButton from "../core/ui/molecules/DepositButton/DepositButton";
import { Icon } from "../core/ui/atoms/Icon/Icon";

interface Props {
  style?: React.CSSProperties;
  username?: string;
  screenName?: string;
  balances?: AccountBalance[];
  currencies?: Array<CurrencyDefinition>;
  activeCurrency?: string;
  showBalance?: boolean;
  showCashierModal?: boolean;
  headerComponent?: boolean;
  settings?: Settings;
  showDepositModal?: () => void;
  unreadNotificationsCount?: number;
  fetchMessages?: () => void;
}

class Loggedin extends React.Component<Props, { menuOpen?: boolean }> {
  constructor(props: Props) {
    super(props);
    this.state = { menuOpen: false };
  }

  render() {
    return (
      <div className={"loggedin"}>
        <div className={"loggedinContainer"}>
          <WidgetSlot slotId={WIDGET_SLOT_IDS.DESKTOP_HEADER} />
          <CasinoCurrencySelector />
          <DepositButton
            className="top-deposit fixed-menu-btn"
            data-testid="header-deposit-button"
          />
          <div
            onClick={() => this.setState({ menuOpen: true })}
            className={"account-button"}
          >
            <Icon
              name="materialAccountCircle"
              data-testid="account-button-icon"
            />
            {(this.props.unreadNotificationsCount ?? 0) > 0 && <span className={"unread-notifications floating"}>{this.props.unreadNotificationsCount}</span>}
          </div>
          <WidgetSlot slotId={WIDGET_SLOT_IDS.CHAT__DESKTOP_HEADER} />
          <Menu
            open={this.state.menuOpen}
            close={() => this.setState({ menuOpen: false })}
          />
        </div>
      </div>
    );
  }
}

const mapStateToProps = (app: AppState) => {
  return {
    username: app.user?.user?.username,
    screenName: app.user?.user?.attributes?.screenName,
    activeCurrency: app.user.activeCurrency,
    balances: app.user.balances,
    currencies: getUserCurrencies(app),
    showBalance: app.user.showBalance,
    showCashierModal: app.payments.cashier.showCashierModal,
    settings: app.settings.settings,
    unreadNotificationsCount: getUnreadNotificationsCount(app),
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    toggleShowUserNavigation: (show: boolean) => dispatch(toggleShowUserNavigation(show)),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
    showDepositModal: () => dispatch(showCashier(true)),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchMessages: () => dispatch(fetchMessages() as any),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(Loggedin);
