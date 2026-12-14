import { useEffect, useRef, useState } from "react";
import { Payment, PaymentMediumProjection, PaymentStatus, PaymentType } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";

export const QR_DEPOSIT_POLL_INTERVAL_MS = 5_000;
export const QR_DEPOSIT_MAX_POLL_MS = 30 * 60_000;
export const QR_DEPOSIT_PAGE_SIZE = 20;
// Ticks do not wait for each other, so a check that hangs is given up before a second tick has passed; at most two stay open at once.
export const QR_DEPOSIT_CHECK_TIMEOUT_MS = 8_000;
// After the cap, a check still in flight gets one more tick to answer before a last check replaces it.
export const QR_DEPOSIT_FINAL_CHECK_WAIT_MS = QR_DEPOSIT_POLL_INTERVAL_MS;
// list-projections requires the statuses to match; every status is asked for so the deposit is found whatever its state.
const ALL_STATUSES = Object.values(PaymentStatus);

const END_STATUSES: ReadonlySet<PaymentStatus | undefined> = new Set([
  PaymentStatus.COMPLETED,
  PaymentStatus.CANCELED,
  PaymentStatus.FAILED_PERMANENTLY,
  PaymentStatus.DECLINED,
  PaymentStatus.RESOLVED,
  PaymentStatus.SETTLING,
]);

// A resolve can credit the deposit, so these refresh the balance just as a completed one does.
const BALANCE_REFRESH_STATUSES: ReadonlySet<PaymentStatus | undefined> = new Set([PaymentStatus.COMPLETED, PaymentStatus.RESOLVED, PaymentStatus.SETTLING]);

export interface QrDepositStatus {
  projection?: PaymentMediumProjection;
  /** Checking stopped at the time cap without the deposit reaching an end state. */
  checkingStopped: boolean;
}

/**
 * Pages through the player's deposits, newest first, until the one with this uid turns up. Ids grow
 * with every payment, so a page that already reaches below the deposit's id means it is not listed.
 */
const findDeposit = async (
  uid: string,
  depositId: number | undefined,
  currency: string | undefined,
  isStopped: () => boolean,
): Promise<PaymentMediumProjection | undefined> => {
  for (let offset = 0; !isStopped(); offset += QR_DEPOSIT_PAGE_SIZE) {
    const response = await getContainer()
      .getTransactionService()
      .listPaymentsTransactions(
        {
          type: PaymentType.DEPOSIT,
          currency,
          statuses: ALL_STATUSES,
          listRequest: { limit: QR_DEPOSIT_PAGE_SIZE, offset },
        },
        // The player did not ask for this check, so a lost session must not reload the page under the QR.
        { silentAuthFailure: true, timeoutMs: QR_DEPOSIT_CHECK_TIMEOUT_MS },
      );
    const items = response?.items ?? [];
    const found = items.find((item) => item.uid === uid);
    const oldestId = items[items.length - 1]?.id;
    if (found || items.length < QR_DEPOSIT_PAGE_SIZE || (depositId != undefined && oldestId != undefined && oldestId <= depositId)) {
      return found;
    }
  }
  return undefined;
};

/**
 * Watches an open QR deposit through the player's payment list. A check that fails or does not find
 * the payment changes nothing, so a broken status check leaves the QR exactly as it was.
 */
export const useQrDepositStatus = (payment?: Payment, onBalanceMayChange?: () => void): QrDepositStatus => {
  const [projection, setProjection] = useState<PaymentMediumProjection>();
  const [checkingStopped, setCheckingStopped] = useState(false);
  // Held in a ref so a new callback from the host does not restart the checks.
  const onBalanceMayChangeRef = useRef(onBalanceMayChange);
  useEffect(() => {
    onBalanceMayChangeRef.current = onBalanceMayChange;
  }, [onBalanceMayChange]);
  const uid = payment?.uid;
  const depositId = payment?.id;
  const currency = payment?.currency;

  useEffect(() => {
    setProjection(undefined);
    setCheckingStopped(false);
    if (!uid) {
      return;
    }
    // Closed drops every answer still to come; the cap only stops new checks, so the answer to one
    // already sent still lands — a tab waking from sleep fires its overdue check and the cap together.
    let isClosed = false;
    let pastCap = false;
    // After the cap one answer is still owed: the check in flight, or a last one if that fails or hangs.
    let finalCheckSent = false;
    let finalCheckTimer: ReturnType<typeof setTimeout> | undefined;
    let checksSent = 0;
    let lastShownCheck = 0;
    let checksInFlight = 0;
    const stopChecking = (): void => {
      clearInterval(interval);
      clearTimeout(deadline);
    };
    const close = (): void => {
      isClosed = true;
      stopChecking();
      clearTimeout(finalCheckTimer);
    };
    const sendLastCheck = (): void => {
      if (isClosed || finalCheckSent) {
        return;
      }
      finalCheckSent = true;
      clearTimeout(finalCheckTimer);
      void check();
    };
    const check = async (): Promise<void> => {
      const checkNumber = ++checksSent;
      checksInFlight++;
      try {
        const found = await findDeposit(uid, depositId, currency, () => isClosed);
        if (pastCap) {
          finalCheckSent = true;
          clearTimeout(finalCheckTimer);
        }
        // Checks overlap, so an answer to an older one must not undo what a newer one already showed.
        if (isClosed || !found || checkNumber < lastShownCheck) {
          return;
        }
        lastShownCheck = checkNumber;
        setProjection(found);
        if (END_STATUSES.has(found.status)) {
          close();
        }
        if (BALANCE_REFRESH_STATUSES.has(found.status)) {
          onBalanceMayChangeRef.current?.();
        }
      } catch {
        // Before the cap the next tick tries again; after it, a failed check would leave a paid deposit on the QR.
        if (pastCap) {
          sendLastCheck();
        }
      } finally {
        checksInFlight--;
      }
    };
    // Every tick sends its own request, so one that never answers cannot stall the checks after it.
    const interval = setInterval(() => void check(), QR_DEPOSIT_POLL_INTERVAL_MS);
    const deadline = setTimeout(() => {
      pastCap = true;
      stopChecking();
      setCheckingStopped(true);
      if (checksInFlight === 0) {
        sendLastCheck();
      } else {
        // A check that never answers would otherwise leave the player without a last look.
        finalCheckTimer = setTimeout(sendLastCheck, QR_DEPOSIT_FINAL_CHECK_WAIT_MS);
      }
    }, QR_DEPOSIT_MAX_POLL_MS);
    return close;
  }, [uid, depositId, currency]);

  return { projection, checkingStopped };
};
