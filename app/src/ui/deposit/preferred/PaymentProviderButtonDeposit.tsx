import { Component } from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { CurrencyDefinition, PaymentMethod, Settings } from "../../../http/protocol";
import { LoginStatus } from "../../../http/Types";
import { initDeposit, initStorePurchase } from "../../../payments/DepositActions";
import { fetchProviders, reset, selectGroup, selectMethod } from "../../../payments/PaymentsActions";
import { DepositState } from "../../../payments/PaymentsReducer";
import "./styles/PaymentProviderButton.scss";
import { t } from "../../../i18n";
import { AppState } from "../../../RootReducer";
import { getActiveGroup } from "../../../selectors/payments-selectors";
import { getActiveCurrency } from "../../../selectors/user-selectors";
import ActiveItem from "./ActiveItem";
import Item from "./Item";

interface State {
  clicked: boolean;
}

interface Props {
  deposit: DepositState;
  selectMethod?: typeof selectMethod;
  selectGroup?: typeof selectGroup;
  initStorePurchase?: (bundleId?: number) => void;
  settings?: Settings;
  selectedBundleId?: number;
  reset?: typeof reset;
  activeSiteCurrency?: CurrencyDefinition;
}

export class PaymentProviderButtonDeposit extends Component<Props, State> {
  constructor(props: Props) {
    super(props);

    this.state = {
      clicked: false,
    };
  }

  componentDidUpdate(prevProps: Props) {
    if (this.props.deposit !== prevProps.deposit) {
      if (this.props.deposit.activeMethod !== prevProps.deposit.activeMethod) {
        if (this.props.settings && this.props.settings.useStoreInsteadOfDeposit) {
          if (this.props.deposit.activeMethod) {
            this.props.initStorePurchase && this.props.initStorePurchase(this.props.selectedBundleId);
          }
        }
      }
    }
  }

  handleClick = () => {
    this.setState({ clicked: !this.state.clicked });
  };

  handleClickMethod = (method: PaymentMethod, group?: boolean) => {
    this.setState({ clicked: !this.state.clicked });
    if (this.props.activeSiteCurrency?.code) {
      if (group) {
        this.props.reset?.(this.props.activeSiteCurrency?.code);
        this.props.selectGroup?.(method.group);
      } else {
        this.props.selectMethod && this.props.selectMethod(method, this.props.activeSiteCurrency?.code);
      }
    }
  };

  render() {
    const { deposit } = this.props;

    if (!deposit || !this.props.activeSiteCurrency?.code || !deposit.methods || !deposit.methods[this.props.activeSiteCurrency.code]) {
      return <span />;
    }
    const renderedGroups: string[] = [];
    return (
      <>
        {deposit.methods[this.props.activeSiteCurrency?.code].filter((m) => m.depositEnabled).length > 1 && deposit.activeMethod ? (
          <div className={"dropdown"}>
            <span className={"title"}>{t("payments.paymentMethod")}</span>
            <a
              className={"btn btn-secondary-popup small"}
              onClick={() => this.props.reset?.(this.props.activeSiteCurrency?.code)}
            >
              {t("payments.show-all")}
            </a>
            <div
              onClick={this.handleClick}
              className={this.state.clicked ? `${"dropbtn"} ${"clicked"}` : "dropbtn"}
            >
              {deposit.activeMethod && (
                <ActiveItem
                  clicked={this.state.clicked}
                  method={deposit.activeMethod}
                />
              )}
            </div>
            <div className={this.state.clicked ? `${"dropdown-content"} ${"clicked"}` : "dropdown-content"}>
              {deposit.methods[this.props.activeSiteCurrency?.code]
                .filter((m) => m.depositEnabled)
                .map((m: PaymentMethod, index: number) => {
                  if (m.group && renderedGroups.find((g) => g === m.group)) {
                    return false;
                  } else if (m.group && m.group.length > 0) {
                    renderedGroups.push(m.group);
                  }
                  return (
                    <Item
                      key={index}
                      method={m}
                      onClick={this.handleClickMethod}
                    />
                  );
                })}
            </div>
          </div>
        ) : null}
      </>
    );
  }
}

const mapStateToProps = (state: AppState) => {
  const { user, payments, settings, store } = state;
  return {
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    user: user.user,
    deposit: payments.deposit,
    settings: settings.settings,
    selectedBundleId: store.selectedBundleId,
    activeSiteCurrency: getActiveCurrency(state),
    activeGroup: getActiveGroup(state),
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    selectMethod: (method: PaymentMethod, currencyCode: string) => dispatch<any>(selectMethod(method, currencyCode)),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    initDeposit: () => dispatch(initDeposit() as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    initStorePurchase: (bundleId?: number) => dispatch(initStorePurchase(bundleId) as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchProviders: () => dispatch(fetchProviders() as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reset: (code?: string) => dispatch(reset(code) as any),
    selectGroup: (group: string) => dispatch(selectGroup(group)),
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(PaymentProviderButtonDeposit as any);
