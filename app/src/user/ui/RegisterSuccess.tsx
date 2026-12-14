import React from "react";
import "./RegisterView.scss";
import { connect } from "react-redux";
import { Redirect } from "react-router";
import { RouteComponentProps } from "react-router-dom";
import "./RegisterSuccess.scss";
import { Dispatch } from "redux";

import { fetchContent } from "../../contenful/ContentfulActions";
import { ContentModelName, GlobalPayload, OnboardingPagePayload } from "../../contenful/types";
import { Settings } from "../../http/protocol";
import { t } from "../../i18n";
import Page from "../../layout/Page";
import Root from "../../layout/Root";
import { showCashier } from "../../payments/DepositActions";
import { CashierSection } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import getLoggedInRedirect from "../../utils/LoggedInRedirect";

interface Props extends RouteComponentProps {
  settings?: Settings;
  onboardingPage?: OnboardingPagePayload;
  global?: GlobalPayload;
  loggedIn?: boolean;

  fetchContent: typeof fetchContent;
  showDepositModal: () => void;
}

interface State {
  startPlaying: boolean;
}

export class RegisterSuccess extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);

    this.state = { startPlaying: false };
  }

  componentDidMount() {
    if (this.props.global === undefined) {
      this.props.fetchContent(ContentModelName.GLOBAL);
    }
    if (this.props.onboardingPage === undefined) {
      this.props.fetchContent(ContentModelName.ONBOARDINGPAGE);
    }
  }

  onStartPlaying() {
    this.setState({ startPlaying: true });
  }

  render() {
    if (this.state.startPlaying) {
      return this.props.settings && <Redirect to={getLoggedInRedirect(this.props.settings)} />;
    }
    if (!this.props.loggedIn) {
      return <Redirect to={"/"} />;
    }
    const imgUrl = this.props.onboardingPage && this.props.onboardingPage?.registerSuccessLogo?.fields?.file?.url;
    const depositText = t("global.depositButton");
    const startText = t("global.startPlaying");

    return (
      <Root>
        <Page>
          <div className="registration-success-container">
            {imgUrl && (
              <div className="success-image">
                <img
                  src={imgUrl}
                  alt={"Success-image"}
                />
              </div>
            )}
            <div className="title">{t("user.registration-success-title")}</div>
            <div className="info">{t("user.registration-success-info")}</div>
            <div className="buttons">
              <div className="row">
                <button
                  onClick={() => this.onStartPlaying()}
                  className="btn btn-cta full-width small"
                >
                  {startText}
                </button>
              </div>
              <div className="row">
                <span
                  onClick={() => this.props.showDepositModal && this.props.showDepositModal()}
                  className="deposit"
                >
                  {depositText}
                </span>
              </div>
            </div>
          </div>
        </Page>
      </Root>
    );
  }
}

const mapStateToProps = ({ user, settings, contentful }: AppState) => ({
  status: user.registration && user.registration.status,
  settings: settings.settings,
  onboardingPage: contentful.onboardingpage,
  global: contentful.global,
  loggedIn: user.user && user.user.loggedIn,
});

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (model: ContentModelName) => dispatch(fetchContent(model) as any),
  showDepositModal: () => dispatch(showCashier(true, CashierSection.DEPOSIT)),
});

export default connect(mapStateToProps, dispatchToProps)(RegisterSuccess);
