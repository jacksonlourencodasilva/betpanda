import React from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { ListBundlesResponse, Settings, UserInfo } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { AppState } from "../RootReducer";
import { claimBonusBundle, fetchStoreBonusBundles } from "../store/StoreActions";
import { fetchBalance } from "../user/UserActions";
import BundleModal from "./BundleModal";

interface State {
  showBonus: boolean;
}

type AllProps = PropsFromState & PropsFromDispatch;

export class BundleBonusContainer extends React.Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);

    this.state = {
      showBonus: false,
    };
  }

  componentDidMount(): void {
    if (this.props.settings && this.props.settings.useStoreInsteadOfDeposit) {
      if (this.props.bonusBundles == undefined) {
        this.props.fetchStoreBonusBundles();
      }
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    if (this.props.bonusBundles !== prevProps.bonusBundles) {
      // if(!this.props.claimedBonus) {
      this.setState({ showBonus: true });
      // }
    }
  }

  handleHideBonus = () => {
    // this.setState({showBonus: false});
  };

  handleClickBundle = (id: number) => {
    this.props.claimBonusBundle(id);
    setTimeout(() => {
      this.props.fetchBalance && this.props.fetchBalance();
    }, 1000);
  };

  render() {
    return (
      <React.Fragment>
        {this.props.bonusBundles && this.props.bonusBundles.items && this.props.bonusBundles.items.length > 0 && this.props.loggedIn && this.props.user && (
          <BundleModal
            onClickBundle={this.handleClickBundle}
            user={this.props.user}
            bundles={this.props.bonusBundles}
            show={this.state.showBonus}
            hide={this.handleHideBonus}
          />
        )}
      </React.Fragment>
    );
  }
}

interface PropsFromState {
  settings?: Settings;
  user?: UserInfo;
  bonusBundles?: ListBundlesResponse;
  loggedIn: boolean;
  claimedBonus: boolean;
}

const mapStateToProps = ({ settings, store, user }: AppState) => {
  return {
    settings: settings.settings,
    user: user.user,
    bonusBundles: store.bonusBundles,
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    claimedBonus: store.claimedBonus,
  };
};

interface PropsFromDispatch {
  fetchStoreBonusBundles: typeof fetchStoreBonusBundles;
  claimBonusBundle: typeof claimBonusBundle;
  fetchBalance: typeof fetchBalance;
}

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchStoreBonusBundles: () => dispatch(fetchStoreBonusBundles() as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    claimBonusBundle: (id: number) => dispatch(claimBonusBundle(id) as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchBalance: () => dispatch(fetchBalance() as any),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(BundleBonusContainer);
