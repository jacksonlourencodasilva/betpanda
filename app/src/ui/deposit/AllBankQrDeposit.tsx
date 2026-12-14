import qrPhSymbol from "../../assets/payments/icons/qrph.png";
import { QrCode } from "../../core/ui/atoms/QrCode/QrCode";
import { Text } from "../../core/ui/atoms/Text/Text";
import { shareQrImage } from "../../core/utils/qrImageShare";
import { Payment } from "../../http/protocol";
import { t } from "../../i18n";
import { QrDepositAmount } from "./QrDepositAmount";
import { WatchedQrDeposit } from "./WatchedQrDeposit";
import "./styles/AllBankQrDeposit.scss";

const QR_FILE_NAME = "qrph.png";
// The copy target's reset strips the browser's button chrome, which would otherwise shrink the code inside grey bars.
const QR_CLASS_NAME = "crypto-qr-container crypto-copy-target";

// Decorative: the code's link or button already carries the name a screen reader needs.
const QR_PH_SYMBOL = (
  <span className="allbank-qr-symbol">
    <img
      src={qrPhSymbol}
      alt=""
    />
  </span>
);

/**
 * A QR Ph deposit. With somewhere to pay it in the browser the code links there; without, tapping
 * it saves or shares the image so the player can open it from their banking app.
 */
export const AllBankQrDeposit = (props: { qrph: string; redirectUrl?: string; payment?: Payment }): JSX.Element => {
  return (
    <WatchedQrDeposit payment={props.payment}>
      <div className="crypto-deposit-container">
        <Text
          size="l"
          bold
          as="div"
          className="text"
        >
          {props.redirectUrl
            ? t("payments.method.allbank_qrph.scan-qr-heading-link", undefined, "Scan the QR code with your bank app, or tap it to open the payment page.")
            : t("payments.method.allbank_qrph.scan-qr-heading", undefined, "Scan the QR code with your bank app, or tap it to save it.")}
        </Text>
        <QrDepositAmount payment={props.payment} />
        {/* QR Ph asks for its symbol at the centre of every code, so the code is drawn at the level that survives it. */}
        <div className="allbank-qr">
          {props.redirectUrl ? (
            <QrCode
              value={props.qrph}
              className={QR_CLASS_NAME}
              errorCorrectionLevel="H"
              href={props.redirectUrl}
              label={t("payments.method.allbank_qrph.open-payment", undefined, "Open the payment page")}
              data-testid="allbank-qrph-deposit-qr"
            >
              {QR_PH_SYMBOL}
            </QrCode>
          ) : (
            <QrCode
              value={props.qrph}
              className={QR_CLASS_NAME}
              errorCorrectionLevel="H"
              onClick={(dataUrl) => void shareQrImage(dataUrl, QR_FILE_NAME)}
              label={t("payments.method.allbank_qrph.save-qr", undefined, "Save the QR code")}
              data-testid="allbank-qrph-deposit-qr"
            >
              {QR_PH_SYMBOL}
            </QrCode>
          )}
        </div>
      </div>
    </WatchedQrDeposit>
  );
};
