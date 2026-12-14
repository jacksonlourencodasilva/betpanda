import { ReactNode } from "react";
import { Text } from "../../core/ui/atoms/Text/Text";
import { Payment, PaymentMediumProjection, PaymentStatus } from "../../http/protocol";
import { t } from "../../i18n";
import { QrDepositAmount } from "./QrDepositAmount";

// These deposits are paid and being handled on our side, so showing the QR again would only invite a second payment.
// PENDING and APPLIED_WAITING_TO_CLEAR still move on, so checking carries on until the deposit is credited.
const PROCESSING_STATUSES: ReadonlySet<PaymentStatus | undefined> = new Set([
  PaymentStatus.PENDING,
  PaymentStatus.APPLIED_WAITING_TO_CLEAR,
  PaymentStatus.RESOLVED,
  PaymentStatus.SETTLING,
]);

const ENDED_UNPAID_STATUSES: ReadonlySet<PaymentStatus | undefined> = new Set([
  PaymentStatus.CANCELED,
  PaymentStatus.FAILED_PERMANENTLY,
  PaymentStatus.DECLINED,
]);

interface QrDepositOutcomeProps {
  payment?: Payment;
  projection?: PaymentMediumProjection;
  /** Checking stopped at its time cap while the deposit still had no outcome. */
  checkingStopped?: boolean;
  /** The QR the player pays, shown for as long as the deposit has no outcome to show instead. */
  children: ReactNode;
}

const Outcome = (props: { testId: string; message: string; children?: ReactNode }): JSX.Element => (
  <div
    className="crypto-deposit-container"
    role="status"
    data-testid={props.testId}
  >
    <Text
      size="l"
      bold
      as="div"
      className="text"
    >
      {props.message}
    </Text>
    {props.children}
  </div>
);

/**
 * Replaces the QR once its deposit has an outcome, so a player is not left looking at a code they
 * have already paid. Statuses with no outcome yet, or none this dialog knows, keep the QR.
 */
export const QrDepositOutcome = ({ payment, projection, checkingStopped, children }: QrDepositOutcomeProps): JSX.Element => {
  const status = projection?.status;
  if (status === PaymentStatus.COMPLETED) {
    const credited = projection?.amount != undefined && projection.currency ? projection : payment;
    return (
      <Outcome
        testId="qr-deposit-received"
        message={t("payments.qr-deposit.received", undefined, "Payment received")}
      >
        <QrDepositAmount
          payment={credited}
          credited
        />
      </Outcome>
    );
  }
  // On a QR deposit a plain failure means the bank reported money that could not be credited as is.
  if (status === PaymentStatus.FAILED) {
    return (
      <Outcome
        testId="qr-deposit-checking"
        message={t(
          "payments.qr-deposit.checking",
          undefined,
          "We have received a payment and are checking it. Do not pay again — contact support if it is not credited.",
        )}
      />
    );
  }
  if (PROCESSING_STATUSES.has(status)) {
    return (
      <Outcome
        testId="qr-deposit-processing"
        message={t("payments.qr-deposit.processing", undefined, "Your deposit is being processed — check your balance or contact support")}
      />
    );
  }
  if (ENDED_UNPAID_STATUSES.has(status)) {
    return (
      <Outcome
        testId="qr-deposit-failed"
        message={t(
          "payments.qr-deposit.failed",
          undefined,
          "This deposit was cancelled or has failed. If you already paid, do not pay again — contact support.",
        )}
      />
    );
  }
  if (checkingStopped) {
    // The QR stays: a player who has not paid yet may still pay it, and the line keeps one who has from paying twice.
    return (
      <>
        {children}
        <div className="crypto-deposit-container">
          <Text
            size="m"
            as="div"
            className="text"
            role="status"
            data-testid="qr-deposit-stopped"
          >
            {t(
              "payments.qr-deposit.stopped",
              undefined,
              "We have stopped checking automatically. If you have already paid, do not pay again — your balance updates when it arrives.",
            )}
          </Text>
        </div>
      </>
    );
  }
  return <>{children}</>;
};
