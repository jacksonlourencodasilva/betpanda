import React, { Component } from "react";
import { connect } from "react-redux";
import { Redirect, RouteComponentProps } from "react-router";
import { Dispatch } from "redux";
import { fetchContent } from "../../contenful/ContentfulActions";
import { ContentModelName, GlobalPayload, OnboardingPagePayload } from "../../contenful/types";
import { Settings, Status } from "../../http/protocol";
import { LoginStatus, ResetPasswordStatus } from "../../http/Types";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";
import getLoggedInRedirect from "../../utils/LoggedInRedirect";
import ResetPasswordPageComponent from "./ResetPasswordPageComponent";

interface State {
  animate: boolean;
  repeatNewPassword?: string;
  newPassword?: string;
}

type AllProps = PropsFromState & PropsFromDispatch & OtherProps;

export class ResetPasswordPage extends Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);

    this.state = {
      animate: false,
    };
  }

  componentDidMount(): void {
    if (this.props.onboardingpage == undefined) {
      this.props.fetchContent(ContentModelName.ONBOARDINGPAGE, this.props.lng);
    } else {
      this.setState({ animate: true });
    }

    if (this.props.global == undefined) {
      this.props.fetchContent(ContentModelName.GLOBAL, this.props.lng);
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    if (this.props.onboardingpage !== prevProps.onboardingpage) {
      if (this.props.onboardingpage != undefined) {
        this.setState({ animate: true });
      }
    }
  }

  goToLogin = () => {
    /* this.props.history.push("/playnow"); */
    this.props.history.push({ search: new URLSearchParams({ type: "login", modal: "auth" }).toString() });
  };

  render() {
    const { onboardingpage, status, loggedIn, global, resetPasswordStatus, settings, emailVerified, phoneNumberVerified } = this.props;

    if (status == Status.SUCCESS && loggedIn) {
      /* return <Redirect to={"/"}/> */
      return <Redirect to={{ search: "" }} />;
    } else if (loggedIn && settings) {
      return this.props && <Redirect to={getLoggedInRedirect(settings, emailVerified, undefined, undefined, phoneNumberVerified)} />;
    }
    return (
      <div>
        {onboardingpage && global && (
          <ResetPasswordPageComponent
            goToLogin={this.goToLogin}
            params={this.props.match.params}
            animate={this.state.animate}
            page={onboardingpage}
            logo={global.logo}
            resetPasswordStatus={resetPasswordStatus}
          />
        )}
      </div>
    );
  }
}

type OtherProps = RouteComponentProps;

interface PropsFromState {
  isFetching: boolean;
  onboardingpage?: OnboardingPagePayload;
  error?: string;
  status?: Status;
  loggedIn: boolean;
  emailVerified: boolean;
  phoneNumberVerified: boolean;
  settings?: Settings;
  global?: GlobalPayload;
  resetPasswordStatus?: ResetPasswordStatus;
  lng: string;
}

interface PropsFromDispatch {
  fetchContent: typeof fetchContent;
}

const mapStateToProps = ({ contentful, user, settings }: AppState) => {
  return {
    isFetching: contentful.isFetching,
    error: contentful.error,
    onboardingpage: contentful.onboardingpage,
    status: user.registration && user.registration.status,
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    emailVerified: user.user?.emailVerified === true,
    phoneNumberVerified: user.user?.phoneNumberVerified === true,
    settings: settings.settings,
    global: contentful.global,
    resetPasswordStatus: user.resetPasswordStatus,
    lng: getContainer().getSettingsService().getActiveLocale().code,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(ResetPasswordPage);
