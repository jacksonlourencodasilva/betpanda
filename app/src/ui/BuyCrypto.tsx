import React from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router";
import { RouteComponentProps } from "react-router-dom";
import { Dispatch } from "redux";
import { fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { CryptoOnrampProvider, CurrencyDefinition } from "../http/protocol";

import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import Loader from "../layout/Loader";
import OnrampWidgetFrame from "./OnrampWidgetFrame";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import { getOnrampCurrency } from "../selectors/payments-selectors";
import { fetchSettings } from "../settings/SettingsActions";
import { fetchBalance } from "../user/UserActions";

class BuyCrypto extends React.Component<AllProps, { currency?: CurrencyDefinition; url?: string; external?: boolean; remint?: boolean }> {
  constructor(props: AllProps) {
    super(props);
    this.state = {};
  }

  componentDidMount() {
    this.init();
  }
  init = () => {
    if (this.props.currency && this.props.currency.code) {
      getContainer()
        .getPaymentsService()
        .launcOnramp(this.props.currency.code)
        .then((r) => {
          this.setState({ url: r.url, external: r.openInNewWindow, remint: r.provider === CryptoOnrampProvider.REMINT });
        });
    }
  };
  componentDidUpdate(prevProps: Readonly<AllProps>) {
    if (this.props.currency != prevProps.currency) {
      this.init();
    }
  }

  render() {
    return (
      <div className="cashier-inner-container buy-crypto content-wrapper">
        {!this.state.url && (
          <div className={"buy-crypto-loading"}>
            {" "}
            <Loader />
          </div>
        )}
        {!this.state.external && this.state.url && (
          <OnrampWidgetFrame
            className={"buy-crypto-iframe " + (this.props.mobile ? "mobile" : "")}
            url={this.state.url}
            remint={this.state.remint}
            onReinit={this.init}
          />
        )}
        {this.state.external && this.state.url && (
          <div className={"open-in-new-tab"}>
            <div>
              <div className={"buy-crypto-description"}>
                <h3 className={"title"}>{t("onramper.title")}</h3>
                {t("onramper.description")}
              </div>
              <a
                className={"btn btn-cta full-width"}
                onClick={() => window.open(this.state.url, "_blank")}
              >
                {t("onramper.open-in-new-window")}
              </a>
              <div className={"disclaimer"}>
                <span className={"disclaimer-title"}>{t("onramper.disclaimer-title")}</span> {t("onramper.disclaimer-description")}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
}

type OtherProps = RouteComponentProps;
type AllProps = PropsFromState & OtherProps;
interface PropsFromState {
  currency?: CurrencyDefinition;
  mobile?: boolean;
}

const mapStateToProps = (state: AppState): PropsFromState => {
  return {
    currency: getOnrampCurrency(state),
    mobile: state.settings.mobile,
  };
};
const mapDispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchSettings: () => dispatch(fetchSettings() as any),
  hide: () => dispatch(showCashier(false)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchBalance: () => dispatch(fetchBalance() as any),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(withRouter<AllProps, any>(BuyCrypto));
