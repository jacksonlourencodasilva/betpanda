import React from "react";
import "./styles/Loggedin.scss";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import CasinoCurrencySelector from "../casino/ui/CasinoCurrencySelector";
import { fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { AccountBalance, CurrencyDefinition, Settings } from "../http/protocol";
import { t } from "../i18n";
import { toggleShowUserNavigation } from "../navigation/NavigationActions";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import { getUnreadNotificationsCount } from "../selectors/messages-selector";
import { getUserCurrencies } from "../selectors/user-selectors";
import { Menu } from "../ui/navigation/Menu";
import { showMenuMobile } from "../user/UserActions";
import { WidgetSlot } from "../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../core/ui/organisms/Widget/widgetSlotIds";
import { Icon } from "../core/ui/atoms/Icon/Icon";

interface Props {
  style?: React.CSSProperties;
  username?: string;
  screenName?: string;
  balances?: AccountBalance[];
  currencies?: Array<CurrencyDefinition>;
  activeCurrency?: string;
  showBalance?: boolean;
  headerComponent?: boolean;
  settings?: Settings;
  showDepositModal?: () => void;
  unreadNotificationsCount?: number;
  hideMenu?: () => void;
  showMenu?: () => void;
}

class MobileLoggedin extends React.Component<Props, { menuOpen?: boolean }> {
  constructor(props: Props) {
    super(props);
    this.state = { menuOpen: false };
  }
  close() {
    this.setState({ menuOpen: false });
    this.props.hideMenu && this.props.hideMenu();
  }
  open() {
    this.setState({ menuOpen: true });
    this.props.showMenu && this.props.showMenu();
  }
  render() {
    return (
      <div className={"loggedin"}>
        <div className={"loggedinContainer"}>
          <WidgetSlot slotId={WIDGET_SLOT_IDS.MOBILE_HEADER} />
          <CasinoCurrencySelector />
          <a
            // eslint-disable-next-line react/no-unknown-property
            ph-autocapture="true"
            // eslint-disable-next-line react/no-unknown-property
            ph-autocapture-event="deposit"
            className={"mobile-top-deposit"}
            onClick={() => this.props.showDepositModal && this.props.showDepositModal()}
          >
            <Icon name="materialAccountBalanceWallet" />
            <span className="top-deposit-text mobile-logged-in">{t("transactions.types.deposit")}</span>
          </a>
          <div
            onClick={() => {
              !this.state.menuOpen && this.open();
            }}
            className={"mobile-account-button " + (this.state.menuOpen ? "active" : "")}
          >
            <Icon name="materialAccountCircle" />
            {(this.props.unreadNotificationsCount ?? 0) > 0 && <span className={"unread-notifications floating"}>{this.props.unreadNotificationsCount}</span>}
          </div>
          <Menu
            open={this.state.menuOpen}
            close={() => this.close()}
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
    hideMenu: () => dispatch(showMenuMobile(false)),
    showMenu: () => dispatch(showMenuMobile(true)),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(MobileLoggedin);
