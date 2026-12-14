import React from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { fetchLastSeenBonusOfferId } from "../bonus/BonusActions";
import { RequestState } from "../bonus/BonusReducer";
import { fetchContent, fetchMultipleContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { LoginStatus } from "../http/Types";
import { getContainer } from "../ioc/IOCSetup";
import { fetchJourneys } from "../journey/UserJourneyActions";
import { Status, UserJourneyState } from "../journey/UserJourneyReducer";
import { fetchRewards } from "../rewards/UserRewardActions";
import { AppState } from "../RootReducer";
import { getHasFetchedLastSeenBonusOffer } from "../selectors/messages-selector";
import { fetchUserInfo } from "../user/UserActions";

type AllProps = PropsFromDispatch & PropsFromState;

export class UserDetails extends React.Component<AllProps> {
  componentDidMount(): void {
    this.props.fetchUserDetails();
    if (this.props.loggedIn && this.props.hasFetchedLastSeenBonusOffer == false) {
      this.props.fetchLastSeenBonusOfferId?.();
    }
    if (this.props.journey?.status === Status.NONE) {
      this.props.fetchJourney?.();
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    if (this.props.loggedIn && prevProps.loggedIn == false && this.props.hasFetchedLastSeenBonusOffer == false) {
      this.props.fetchLastSeenBonusOfferId?.();
    }
    if (this.props.loggedIn && prevProps.loggedIn == false && this.props.rewardsStatus == RequestState.NONE) {
      this.props.fetchRewards?.();
    }
  }

  render() {
    return <div></div>;
  }
}

interface PropsFromState {
  loggedIn: boolean;
  hasFetchedLastSeenBonusOffer?: boolean;
  rewardsStatus?: RequestState;
  journey?: UserJourneyState;
}

interface PropsFromDispatch {
  fetchUserDetails: () => void;
  fetchLastSeenBonusOfferId?: () => void;
  fetchRewards?: () => void;
  fetchJourney?: () => void;
}

const stateToProps = (state: AppState) => {
  const { user, settings } = state;
  return {
    rewardsStatus: state.rewards.rewardsStatus,
    balances: user.balances,
    activeCurrency: user.activeCurrency,
    lng: getContainer().getSettingsService().getActiveLocale().code,
    userInfo: user.user,
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    currencies: settings.settings && settings.settings.currencies,
    hasFetchedLastSeenBonusOffer: getHasFetchedLastSeenBonusOffer(state),
    journey: state.journey,
    appMode: state.user.appMode,
  };
};

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchUserDetails: () => dispatch(fetchUserInfo() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchMultipleContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchMultipleContent(contentModelName, locale) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchLastSeenBonusOfferId: () => dispatch(fetchLastSeenBonusOfferId() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchRewards: () => dispatch(fetchRewards() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchJourney: () => dispatch(fetchJourneys() as any),
});

export default connect(stateToProps, dispatchToProps)(UserDetails);
