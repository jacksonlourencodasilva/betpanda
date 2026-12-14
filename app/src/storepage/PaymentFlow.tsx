import React, { Component } from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { CurrencyDefinition, ListBundlesResponse, PaymentMethod, Settings, UserInfo } from "../http/protocol";
import Page from "../layout/Page";
import { fetchProviders, selectMethod } from "../payments/PaymentsActions";
import { DepositPhase, DepositState } from "../payments/PaymentsReducer";
import { AppState } from "../RootReducer";
import { getActiveCurrency } from "../selectors/user-selectors";
import { StoreStateStatus } from "../store/StoreReducer";
import "./styles/PaymentFlow.scss";
import ChooseMethod from "../ui/deposit/ChooseMethod";
import DepositProviderContent from "../ui/deposit/DepositProviderContent";
import DepositResultView from "../ui/deposit/DepositResultView";
import PaymentProviderButtonDeposit from "../ui/deposit/preferred/PaymentProviderButtonDeposit";

type AllProps = PropsFromState & PropsFromDispatch;

export class PaymentFlow extends Component<AllProps> {
  constructor(props: AllProps) {
    super(props);
  }

  componentDidMount(): void {
    if (this.props.deposit !== undefined) {
      this.props.fetchProviders && this.props.fetchProviders();
    }
  }
  render() {
    const { deposit } = this.props;
    if (!deposit || !deposit.activeCurrency || !deposit.methods) {
      return <span />;
    }
    const phase = deposit.phase;

    return (
      <Page>
        <div className={"deposit-wrapper"}>
          <div className={"paymentSelectorButton"}>
            <PaymentProviderButtonDeposit />
          </div>
          <div className={"pf-deposit-container"}>
            <div className={"payment-content"}>
              {phase == DepositPhase.CHOOSE_METHOD && <ChooseMethod />}
              {phase == DepositPhase.PROVIDER_CONTENT && <DepositProviderContent />}
              {phase == DepositPhase.DEPOSIT_RESULT && <DepositResultView />}
            </div>
          </div>
        </div>
      </Page>
    );
  }
}

interface PropsFromState {
  status?: StoreStateStatus;
  deposit: DepositState;
  bundles?: ListBundlesResponse;
  selectedBundleId?: number;
  user?: UserInfo;
  settings?: Settings;
  activeSiteCurrency?: CurrencyDefinition;
}

interface PropsFromDispatch {
  fetchProviders?: () => void;
  choosePaymentMethod?: (method: PaymentMethod, currencyCode: string) => void;
}

const mapStateToProps = (state: AppState) => {
  const { store, payments, user, settings } = state;
  return {
    status: store.status,
    bundles: store.bundles,
    selectedBundleId: store.selectedBundleId,
    deposit: payments.deposit,
    user: user.user,
    settings: settings.settings,
    activeSiteCurrency: getActiveCurrency(state),
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchProviders: () => dispatch(fetchProviders() as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    choosePaymentMethod: (method: PaymentMethod, currencyCode: string) => dispatch<any>(selectMethod(method, currencyCode)),
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(PaymentFlow as any);
