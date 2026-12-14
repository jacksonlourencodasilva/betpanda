import React, { Component } from "react";
import { connect } from "react-redux";
import { Redirect, RouteComponentProps } from "react-router";
import { Link } from "react-router-dom";
import { Dispatch } from "redux";
import { fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { QrCode } from "../core/ui/atoms/QrCode/QrCode";
import { AccountBalance, MultiFactorAuthProvider, MultiFactorAuthResponse, Settings, TransferLimit, UserInfo } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import InnerPage from "../layout/InnerPage";
import Page from "../layout/Page";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import { Spinner } from "../ui/Spinner";
import "./styles/ProfilePageMfa.scss";
import { UserService } from "../user/UserService";
import { getContainer } from "../ioc/IOCSetup";
import { t } from "../i18n";
import CloseIcon from "../utils/closeIcon";
import VerifyIcon from "../utils/verifyIcon";

interface State {
  animate?: boolean;
  status?: Status;
  response?: MultiFactorAuthResponse;
  provider?: MultiFactorAuthProvider;
}

type AllProps = PropsFromState & PropsFromDispatch & OtherProps;
enum Status {
  SELECT,
  SELECT_ERROR,
  IN_PROGRESS,
  VERIFY,
  VERIFY_ERROR,
  COMPLETE,
}
export class MfaPage extends Component<AllProps, State> {
  userService: UserService;
  constructor(props: AllProps) {
    super(props);
    this.userService = getContainer().getUserService();
    this.state = {
      animate: false,
      status: Status.SELECT,
    };
  }

  componentDidMount(): void {
    this.setState({ animate: true });

    if (this.props.settings == undefined) {
      this.props.fetchSettings();
    }
  }
  selectProvider(provider: MultiFactorAuthProvider) {
    this.setState({ status: Status.IN_PROGRESS, provider: provider });
    this.userService
      .enableMfa(provider)
      .then((r) => {
        this.setState({ status: Status.VERIFY, response: r });
      })
      .catch(() => {
        this.setState({ status: Status.SELECT_ERROR });
      });
  }
  verify(code: string) {
    if (!this.state.provider) {
      return;
    }
    this.setState({ status: Status.IN_PROGRESS });
    this.userService
      .verifyMfa(this.state.provider, code)
      .then(() => {
        this.setState({ status: Status.COMPLETE, response: undefined });
      })
      .catch(() => {
        this.setState({ status: Status.VERIFY_ERROR });
      });
  }

  handleGoBack = () => {
    this.props.history.goBack();
  };

  render() {
    const { isFetching, loggedIn, user } = this.props;
    if (user !== undefined) {
      if (!loggedIn) {
        return <Redirect to={"/"} />;
      }
    }

    return (
      <div>
        {isFetching ? (
          <Spinner />
        ) : (
          <div>
            <Root>
              <Page>
                <div className={"mfaPageContainer container"}>
                  <InnerPage>
                    <Link
                      className="close"
                      to="/account/profile"
                    >
                      <i className="material-icons">close</i>
                    </Link>
                    <div className={`innerContainer mfa-container`}>
                      {this.state.status == Status.SELECT_ERROR && (
                        <div className={`content-wrapper error`}>
                          <h4 className={`title`}>{t("mfa.error.title")}</h4>
                          <p className="error-text">{t("mfa.error.description")}</p>
                        </div>
                      )}
                      {this.state.status == Status.SELECT && (
                        <SelectProvider selectProvider={(provider: MultiFactorAuthProvider) => this.selectProvider(provider)} />
                      )}
                      {(this.state.status == Status.VERIFY || this.state.status == Status.VERIFY_ERROR) && (
                        <VerifyProvider
                          status={this.state.status}
                          provider={this.state.provider}
                          verify={(code) => this.verify(code)}
                          response={this.state.response}
                        />
                      )}
                      {this.state.status == Status.COMPLETE && (
                        <div className={`content-wrapper success`}>
                          <div className={`verifyIconWrapper`}>
                            <VerifyIcon
                              className={`verifySuccess`}
                              animate={true}
                            />
                          </div>
                          <h4 className={`title`}>{t("mfa.success.title")}</h4>
                          <p className={`text-success`}>{t("mfa.success.description")}</p>
                          <Link
                            to={"/account/profile"}
                            className={"btn btn-primary"}
                          >
                            {t("mfa.success.continue")}
                          </Link>
                        </div>
                      )}
                    </div>
                  </InnerPage>
                </div>
              </Page>
            </Root>
          </div>
        )}
      </div>
    );
  }
}
const VerifyProvider = (props: { status: Status; provider?: MultiFactorAuthProvider; response?: MultiFactorAuthResponse; verify: (code: string) => void }) => {
  const response = props.response;
  if (!response) {
    return <div />;
  }

  return (
    <div>
      {props.provider == MultiFactorAuthProvider.OTP && (
        <VerifyOTP
          status={props.status}
          response={response}
          verify={(code: string) => props.verify(code)}
        />
      )}
      {props.provider == MultiFactorAuthProvider.EMAIL && (
        <VerifyEmail
          status={props.status}
          response={response}
          verify={(code: string) => props.verify(code)}
        />
      )}
    </div>
  );
};

interface VerifyEmailProps {
  status: Status;
  response: MultiFactorAuthResponse;
  verify: (code: string) => void;
}
class VerifyEmail extends React.Component<VerifyEmailProps, { code?: string }> {
  constructor(props: VerifyEmailProps) {
    super(props);
    this.state = { code: "" };
  }
  verify() {
    if (this.state.code && this.state.code.length > 0) {
      this.props.verify(this.state.code);
    }
  }
  render() {
    return (
      <div className={`verify-email`}>
        <h4 className={`title`}>{t("mfa.email.title")}</h4>
        <p className={"mfa-description verify-email"}>{t("mfa.email.sent")}</p>
        {this.props.status == Status.VERIFY_ERROR && (
          <p className={"error-text"}>
            <CloseIcon
              className={`invalid-icon`}
              animate={false}
            />{" "}
            {t("mfa.invalid-code")}
          </p>
        )}
        <div className={"form-group"}>
          <label className={"label"}>{t("mfa.code")}</label>
          <input
            type={"text"}
            className={"form-control"}
            placeholder={t("mfa.email.code-placeholder")}
            value={this.state.code}
            onChange={(e) => this.setState({ code: e.target.value })}
          />
        </div>
        <a
          className={"btn btn-cta full-width"}
          onClick={() => this.verify()}
        >
          {t("mfa.activate")}
        </a>
      </div>
    );
  }
}
interface VerifyOTPProps {
  status: Status;
  response: MultiFactorAuthResponse;
  verify: (code: string) => void;
}
class VerifyOTP extends React.Component<VerifyOTPProps, { code?: string }> {
  constructor(props: VerifyOTPProps) {
    super(props);
    this.state = { code: "" };
  }
  verify() {
    if (this.state.code && this.state.code.length == 6) {
      this.props.verify(this.state.code);
    }
  }
  render() {
    const response = this.props.response;
    const url = `otpauth://totp/${response.issuer}:${response.username}?secret=${response.secret}&issuer=${response.issuer}&algorithm=SHA1&digits=6&period=30&image=${response.imageUrl}`;
    return (
      <div className={`verify-otp`}>
        <h4 className={`title`}>{t("mfa.app.title")}</h4>
        <p className={`info`}>{t("mfa.app.step1")}</p>
        <div className={"qr-container"}>
          <QrCode
            value={url}
            alt={t("mfa.app.qr-alt", undefined, "Authenticator setup QR code")}
          />
        </div>
        <div className={"open-button-container"}>
          <a
            className={"btn btn-primary full-width"}
            href={url}
          >
            {t("mfa.app.same-device")}
          </a>
        </div>
        <p className={`info`}>{t("mfa.app.step2")}</p>
        {this.props.status == Status.VERIFY_ERROR && (
          <p className={"error-text"}>
            <CloseIcon
              className={`invalid-icon`}
              animate={false}
            />{" "}
            {t("mfa.invalid-code")}
          </p>
        )}
        <div className={"form-group"}>
          <label className={`label`}>{t("mfa.code")}</label>
          <input
            type={"text"}
            className={"form-control"}
            placeholder={t("mfa.app.code-placeholder")}
            value={this.state.code}
            onChange={(e) => this.setState({ code: e.target.value })}
          />
        </div>
        <a
          className={"btn btn-cta full-width"}
          onClick={() => this.verify()}
        >
          {t("mfa.activate")}
        </a>
      </div>
    );
  }
}

const SelectProvider = (props: { selectProvider: (provider: MultiFactorAuthProvider) => void }) => {
  return (
    <div className={"select-provider"}>
      <h5 className={`title`}>{t("mfa.select.title")}</h5>
      <p className={"mfa-description"}>{t("mfa.select.description")}</p>
      <div className={"mfa-providers"}>
        <div
          className={"mfa-provider"}
          onClick={() => props.selectProvider(MultiFactorAuthProvider.OTP)}
        >
          <div className={"icon"}>
            <i className={"material-icons"}>tablet_mac</i>
          </div>
          <div className={"content"}>
            <h6 className={"subTitle"}>{t("mfa.select.app-title")}</h6>
            <p className={"text"}>{t("mfa.select.app-description")}</p>
          </div>
        </div>

        <div
          className={"mfa-provider"}
          onClick={() => props.selectProvider(MultiFactorAuthProvider.EMAIL)}
        >
          <div className={"icon"}>
            <i className={"material-icons"}>email</i>
          </div>
          <div className={"content"}>
            <h6 className={"subTitle"}>{t("mfa.select.email-title")}</h6>
            <p className={"text"}>{t("mfa.select.email-description")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
type OtherProps = RouteComponentProps;

interface PropsFromState {
  isFetching: boolean;
  settings?: Settings;
  loggedIn: boolean;
  user?: UserInfo;
  balances?: AccountBalance[];
  transferLimits?: TransferLimit[];
  activeCurrency?: string;
}

interface PropsFromDispatch {
  fetchContent: typeof fetchContent;
  fetchSettings: typeof fetchSettings;
}

const mapStateToProps = ({ contentful, settings, user, payments }: AppState) => {
  return {
    isFetching: contentful.isFetching,
    error: contentful.error,
    settings: settings.settings,
    loggedIn: LoginStatus.LOGGED_IN == user.status,
    user: user.user,
    balances: user.balances,
    transferLimits: settings.settings && settings.settings.transferLimits,
    activeCurrency: payments.withdraw && payments.withdraw.activeCurrency,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchSettings: () => dispatch(fetchSettings() as any),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(MfaPage);
