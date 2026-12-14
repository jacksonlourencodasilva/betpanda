import React from "react";
import { connect } from "react-redux";
import { Redirect } from "react-router";
import { Dispatch } from "redux";
import { fetchContent } from "../../contenful/ContentfulActions";
import { ContentModelName, OnboardingPagePayload } from "../../contenful/types";
import { QrCode } from "../../core/ui/atoms/QrCode/QrCode";
import { Text } from "../../core/ui/atoms/Text/Text";
import { copyToClipboard } from "../../core/utils/clipboard";
import { Payment, PaymentDialog, PaymentMethod, Settings } from "../../http/protocol";
import { t } from "../../i18n";
import { initDeposit, initStorePurchase } from "../../payments/DepositActions";
import { PaymentStateStatus } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import { Spinner } from "../Spinner";
import "./styles/Deposit.scss";
import { OpenInNewWindow } from "./OpenInNewWindow";
import { AllBankQrDeposit } from "./AllBankQrDeposit";
import { QrDepositAmount } from "./QrDepositAmount";
import { WatchedQrDeposit } from "./WatchedQrDeposit";
import CoinpaymentsDepositComponent from "./providerComponents/CoinpaymentsDepositComponent";
import { reset } from "../../payments/PaymentsActions";

function LoadingText({ text }: { text: string }) {
  return <span>{text}</span>;
}

interface Props {
  dialog?: PaymentDialog;
  status?: PaymentStateStatus;
  initDeposit?: () => void;
  fetchContent: typeof fetchContent;
  onboardingPage?: OnboardingPagePayload;
  settings?: Settings;
  method?: PaymentMethod;
}

interface State {
  cancel: boolean;
}

export class DepositProviderContent extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { cancel: false };
  }

  componentDidMount(): void {
    window.addEventListener("message", (e) => {
      if (e.data == "expay.iframe.close") {
        this.setState({ cancel: true });
      }
    });
    if (this.props.status == PaymentStateStatus.NONE) {
      if (this.props.settings && this.props.settings.useStoreInsteadOfDeposit) {
        // this is handled in PaymentProviderButtonDeposit
        // this.props.initStorePurchase && this.props.initStorePurchase(this.props.bundleId);
      } else {
        this.props.initDeposit && this.props.initDeposit();
      }
    }
    if (this.props.onboardingPage == undefined) {
      this.props.fetchContent(ContentModelName.ONBOARDINGPAGE);
    }
  }
  componentDidUpdate(prevProps: Readonly<Props>): void {
    if (this.props.status != prevProps.status && this.props.status == PaymentStateStatus.NONE) {
      if (this.props.settings && this.props.settings.useStoreInsteadOfDeposit) {
        // this is handled in the PaymentProviderButtonDeposit
        // this.props.initStorePurchase && this.props.initStorePurchase();
      } else {
        this.props.initDeposit && this.props.initDeposit();
      }
    }
  }

  render() {
    if (this.state.cancel == true) {
      return <Redirect to={"/"} />;
    }
    const props = this.props;
    const dialog = props.dialog;
    const provider = dialog && dialog.payment && dialog.payment.provider;
    const method = dialog?.payment?.attributes?.["PAYMENT_METHOD"];
    const isStore = props.settings && props.settings.useStoreInsteadOfDeposit;
    if (props.status == PaymentStateStatus.DEPOSIT_ERROR_INITIALIZING && props.method?.provider == "allbank") {
      return <AllBankDepositUnavailable />;
    }
    if (props.status != PaymentStateStatus.DEPOSIT_INITIALIZED) {
      return (
        <div
          className="loading-address"
          style={{ height: "200px" }}
        >
          <LoadingText text={t("global.addressLoadingText")} />
          <Spinner />
        </div>
      );
    } else {
      return (
        <div>
          {dialog && dialog.iframeUrl && !dialog.openInNewWindow && provider != "coinpayments" && (
            <iframe
              className={"payment-provider-iframe"}
              frameBorder={0}
              src={dialog.iframeUrl}
              width={"100%"}
              height={"200px"}
            />
          )}
          {dialog && dialog.iframeUrl && dialog.openInNewWindow && provider != "coinpayments" && <OpenInNewWindow url={dialog.iframeUrl} />}
          {dialog && dialog.iframeUrl && !dialog.openInNewWindow && provider == "coinpayments" && (
            <CoinpaymentsDepositComponent
              isIframe={true}
              url={dialog.iframeUrl}
              isStore={isStore}
            />
          )}
          {dialog &&
            !dialog.openInNewWindow &&
            dialog.customContext &&
            dialog.customContext.address &&
            dialog.payment &&
            dialog.payment.currency &&
            props.onboardingPage && (
              <CryptoDeposit
                address={dialog.customContext.address}
                currency={dialog.payment.currency}
              />
            )}
          {provider == "maya" && method == "MAYA_ONE_TIME_WALLET_QRPH" && (
            <MayaQRPHDeposit
              qrText={dialog?.customContext["qrCodeBody"]}
              redirectUrl={dialog?.customContext["redirectUrl"]}
              payment={dialog?.payment}
            ></MayaQRPHDeposit>
          )}
          {provider == "allbank" && method == "ALLBANK_QRPH" && dialog?.customContext?.["qrph"] && (
            <AllBankQrDeposit
              qrph={dialog.customContext["qrph"]}
              redirectUrl={dialog.customContext["redirectUrl"]}
              payment={dialog.payment}
            />
          )}
        </div>
      );
    }
  }
}
/**
 * Stands in for the AllBank QR Ph deposit view when the deposit dialog could not be opened, pointing the player to
 * later or another method. The server's error text is never shown: it can carry provider detail or a payment id the
 * player must not see.
 */
export const AllBankDepositUnavailable = (): JSX.Element => (
  <div
    className="crypto-deposit-container"
    data-testid="allbank-deposit-unavailable"
  >
    <Text
      size="l"
      bold
      as="div"
      className="text"
      role="alert"
    >
      {t("payments.method.allbank_qrph.unavailable", undefined, "QR Ph deposits are temporarily unavailable. Please try again later or use another method.")}
    </Text>
  </div>
);
export const MayaQRPHDeposit = (props: { qrText: string; redirectUrl: string; payment?: Payment }): JSX.Element => {
  return (
    <WatchedQrDeposit payment={props.payment}>
      <div className="crypto-deposit-container">
        <Text
          size="l"
          bold
          as="div"
          className="text"
        >
          {t("payments.method.maya_one_time_wallet_qrph.scan-qr-heading", undefined, "Use your Bank or e-Wallet's App to scan QR code or click on it to open.")}
        </Text>
        <QrDepositAmount payment={props.payment} />
        <div className="crypto-qr-container">
          <QrCode
            value={props.qrText}
            href={props.redirectUrl}
            label={t("payments.method.maya_one_time_wallet_qrph.open-payment", undefined, "Open the payment page")}
            data-testid="maya-qrph-deposit-qr"
          />
        </div>
      </div>
    </WatchedQrDeposit>
  );
};

export const CryptoDeposit = (props: { address: string; currency: string }) => {
  return (
    <div className={"crypto-deposit-container"}>
      <Text
        size="l"
        bold
        as="div"
        className={"text"}
      >
        {t("payments.address").replace("|currency|", props.currency)}
      </Text>
      <div className={"crypto-qr-container"}>
        <OldCryptoQR address={props.address} />
      </div>
      <div className={"form-control crypto-address"}>
        <Text
          size="s"
          as="span"
          className={"address"}
          id={"cryptoAddress"}
        >
          {props.address}
        </Text>
        <i
          className={"material-icons"}
          data-testid="legacy-crypto-deposit-address-copy"
          onClick={() => void copyToClipboard(props.address)}
        >
          content_copy
        </i>
      </div>
    </div>
  );
};
export const OldCryptoQR = (props: { address: string }): JSX.Element => (
  <QrCode
    value={props.address}
    alt={t("payments.deposit-address-qr-alt", undefined, "Deposit address QR code")}
  />
);
const mapStateToProps = (app: AppState) => ({
  dialog: app.payments.deposit.depositDialog,
  status: app.payments.deposit.status,
  global: app.contentful.global,
  onboardingPage: app.contentful.onboardingpage,
  settings: app.settings.settings,
  bundleId: app.store.selectedBundleId,
  user: app.user.user,
  method: app.payments.deposit.activeMethod,
});
const mapDispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initDeposit: () => dispatch(initDeposit() as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initStorePurchase: (bundleId?: number) => dispatch(initStorePurchase(bundleId) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchContent: (contentModelName: ContentModelName, locale?: string) => dispatch(fetchContent(contentModelName, locale) as any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  changePaymentProvider: () => dispatch(reset() as any),
});
export default connect(mapStateToProps, mapDispatchToProps)(DepositProviderContent);
