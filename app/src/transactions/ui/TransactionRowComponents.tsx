import clsx from "clsx";
import React, { HTMLAttributes, useState } from "react";
import { Spinner } from "react-bootstrap";
import { Icon, IconName } from "../../core/ui/atoms/Icon/Icon";
import { CopyConfirmation } from "../../core/ui/molecules/CopyConfirmation/CopyConfirmation";
import { PaymentStatus, PaymentType, Product } from "../../http/protocol";
import { t } from "../../i18n";
import { Status } from "../../journey/UserJourneyReducer";
import { copyToClipboard } from "../../core/utils/clipboard";
import { getAmountClass, getTypeIcon } from "../TransactionUtils";

/**
 * How long the copy confirmation stays up in a transaction row. Briefer than the molecule's
 * standalone default: in a dense table the popover overlaps neighbouring rows, where it is more
 * intrusive than informative.
 */
export const CONFIRMATION_DWELL_MS = 380;

export type TransactionTypes = {
  product?: Product | string;
  type?: string;
  game?: string;
  timeStamp?: string | number;
  class?: string;
};

export type TransactionReference = {
  reference?: string;
};

export type TransactionAmount = {
  amount?: number | string;
  currency?: string;
};

export type TransactionData = TransactionAmount | TransactionReference | TransactionTypes;

export interface TransactionComponentPropss<T> {
  value: TransactionData | T;
  identifier: string;
}

/**
 * @ColumnComponent - General Amount column ( POKER, CASINO, SPORTSBOOK )
 *
 */

export const TransactionAmountComponent = <T extends TransactionData>({ value, identifier }: TransactionComponentPropss<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", `transaction-table__cell-component--${identifier}`)}>
      {identifier === "amount" && "amount" in value && (
        <>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--amount", getAmountClass(value.amount as any))}>
            {value.amount}
          </span>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--currency", getAmountClass(value.amount as any))}>
            {value.currency}
          </span>
        </>
      )}
    </div>
  );
};

export const MemoizedTransactionAmountComponent = React.memo(TransactionAmountComponent);

/**
 * @ColumnComponent - General Type column ( POKER, CASINO, SPORTSBOOK )
 *
 */

export const TransactionTypeComponent = <T extends TransactionData>({ value, identifier }: TransactionComponentPropss<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", `transaction-table__cell-component--${identifier}`)}>
      {identifier === "type" && "product" in value && (
        <>
          <div className={clsx("transaction-table__cell-content--wapper")}>
            <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--icon")}>
              {
                <Icon
                  className="transaction-icon"
                  name={value.class !== "positive" ? "deposit" : "withdraw"}
                />
              }
            </span>
            <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--product")}>{value.product}</span>
            <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--type")}>{value.type}</span>
            <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--game")}>{value.game}</span>
          </div>
          <div className={clsx("transaction-table__cell-content--wapper")}>
            <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--timeStamp")}>{value.timeStamp}</span>
          </div>
        </>
      )}
    </div>
  );
};

export const MemoizedTransactionTypeComponent = React.memo(TransactionTypeComponent);

/**
 * @ColumnComponent - General Type column ( POKER, CASINO, SPORTSBOOK )
 *
 */

export const TransactionRefernceComponent = <T extends TransactionData>({ value, identifier }: TransactionComponentPropss<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", `transaction-table__cell-component--${identifier}`)}>
      {identifier === "reference" && "reference" in value && (
        <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--reference")}>{value.reference}</span>
      )}
    </div>
  );
};

export const MemoizedTransactionRefernceComponent = React.memo(TransactionRefernceComponent);

/**
 * @ColumnComponent - Table pagination and status component
 *
 */

interface TableStatusAndPaginationProps {
  status: Status;
  handlePagination: () => void;
  hasTransactions: boolean;
  hasMore: boolean;
  activeCurrency?: { name?: string; code?: string };
}

export const TableStatusAndPaginations: React.FC<TableStatusAndPaginationProps> = ({ status, handlePagination, hasTransactions, activeCurrency, hasMore }) => {
  const isLoading = status == Status.LOADING;
  return (
    <div className={clsx("transaction-table__status-pagination")}>
      {!hasTransactions && isLoading && (
        <div className={clsx("transaction-table", "transaction-table__spinner")}>
          <Spinner
            animation="border"
            className={clsx("transaction-table__spinner--spinner")}
          />
        </div>
      )}
      {hasMore && hasTransactions && (
        <div className={clsx("transaction-table", "transaction-table__paginate")}>
          <button
            className="transaction-table-paginate--btn btn btn-cta"
            onClick={handlePagination}
            disabled={isLoading}
            data-testid="transactions-load-more"
          >
            {isLoading ? (
              <Spinner
                size="sm"
                role="status"
                animation="border"
                className={clsx("transaction-table__spinner--spinner")}
              />
            ) : (
              t("cashier.more")
            )}
          </button>
        </div>
      )}
      {status == Status.ERROR && (
        <div className={clsx("transaction-table", "transaction-table__error")}>
          <span className={clsx("transaction-table__error--span")}>{t("transactions.transaction_wallet_table.error")}</span>
        </div>
      )}
      {!hasTransactions && status == Status.DONE && (
        <div className="transaction-table__status">
          <span className={clsx("transaction-table__no-data--span")}>{t("transactions.messages.no-transactions-title")}</span>
          <div className={"currency-icon-container"}>
            <i className={"currency-icon currency-icon-" + activeCurrency?.code?.toLocaleLowerCase()}></i>
          </div>
          <span className={clsx("transaction-table__no-data--span")}>{activeCurrency?.name}</span>
        </div>
      )}
    </div>
  );
};

type TransactionComponentProps<T> = {
  value: T;
};

/**
 * @ColumnComponent - Amount Column - Wallet Transaction
 *
 */

const WalletTransactionCellAmountComponent = <T extends { amount: string; currency: string; status?: PaymentStatus }>({
  value,
}: TransactionComponentProps<T>): JSX.Element => {
  const { amount, currency, status } = value;
  const numericAmount = Number(amount); // Convert to number
  const amountClass = getAmountClass(numericAmount, undefined, status);

  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--amount")}>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--value", amountClass)}>
        {status === PaymentStatus.CANCELED || status === PaymentStatus.DECLINED ? Math.abs(numericAmount).toString() : amount}
      </span>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--currency", amountClass)}>{currency}</span>
    </div>
  );
};

export const MemoizedTransactionCellAmountComponent = React.memo(WalletTransactionCellAmountComponent);

/**
 * @ColumnComponent - Status Column - Wallet Transaction
 *
 */

interface TransactionCellStatusComponentProps<T> extends HTMLAttributes<HTMLDivElement> {
  value: T;
}

const WalletTransactionCellStatusComponent = <T extends { name: string; classname: string }>({
  value,
  ...props
}: TransactionCellStatusComponentProps<T>): JSX.Element => {
  const { name, classname } = value;

  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--status")}>
      <div
        className={clsx("transaction-table__cell-content", "transaction-table__cell-content--status-label", classname)}
        {...props}
      >
        <span className={clsx("transaction-table__cell-content--value")}>{name}</span>
      </div>
    </div>
  );
};

export const MemoizedTransactionCellTransactioComponent = React.memo(WalletTransactionCellStatusComponent);

/**
 * @ColumnComponent - Reference Column - Wallet Transaction
 *
 */

const WalletTransactionCellReferenceComponent = <T extends string>({ value }: TransactionComponentProps<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--reference")}>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--value")}>{value}</span>
    </div>
  );
};

export const MemoizedTransactionCellReferenceComponent = React.memo(WalletTransactionCellReferenceComponent);

/**
 * @ColumnComponent - Type Column - Wallet Transaction
 *
 */

const WalletTransactionCellTypeComponent = <T extends { type: PaymentType; translations: string; class: string }>({
  value,
}: TransactionComponentProps<T>): JSX.Element => {
  const typeIcon = getTypeIcon(value.type);

  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--type")}>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--icon")}>
        <Icon
          className="transaction-icon"
          name={typeIcon}
        />
      </span>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--value")}>{value.translations}</span>
    </div>
  );
};

export const MemoizedTransactionCellTypeComponent = React.memo(WalletTransactionCellTypeComponent);

/**
 * @ColumnComponent - Timestamp Column - Wallet Transaction
 */
const WalletTransactionCellTimeStampComponent = <T extends string>({ value }: TransactionComponentProps<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--timeStamp")}>
      <span className={clsx("transaction-table__cell-content", "transaction-table__cell-content--value")}>{value}</span>
    </div>
  );
};

export const MemoizedTransactionCellTimeStampComponent = React.memo(WalletTransactionCellTimeStampComponent);

/**
 * @ColumnComponent - Cancel Payment Column - Wallet Transaction
 *
 */

interface TransactionCancelPaymentProps<T> extends HTMLAttributes<HTMLButtonElement> {
  value: T;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WalletTransactionColumnCancelComponent = <T extends { action: any; hasAction: boolean }>({
  value,
  ...props
}: TransactionCancelPaymentProps<T>): JSX.Element => {
  return (
    <div className={clsx("transaction-table__cell-component", "transaction-table__cell-component--cancel")}>
      <div className={clsx()}>
        {value.hasAction && (
          <button
            className={clsx("transaction-table__cell-content", "transaction-table__cell-content--button")}
            {...props}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};

export const MemoizedTransactionColumnCancelComponent = React.memo(WalletTransactionColumnCancelComponent);

/**
 * @ColumnComponent - Transaction Id Column - Wallet Transaction
 *
 */

interface TransactionTransactionIdProps<T> extends HTMLAttributes<HTMLDivElement> {
  value: T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WalletTransactionColumnTransactionIdComponent = <T extends { transactionId: any; referenceUrl: string; status: PaymentStatus }>({
  value,
  ...props
}: TransactionTransactionIdProps<T>): JSX.Element => {
  const { transactionId, referenceUrl, status } = value;
  const pendingValue = status === PaymentStatus.PENDING || status === PaymentStatus.INITIATED;
  const inputValue = pendingValue ? t("transactions.status.pending-approval") : transactionId;
  const [copied, setCopied] = useState(false);
  const [copyCount, setCopyCount] = useState(0);

  const copyAndConfirm = async (): Promise<void> => {
    // A refused write leaves the clipboard holding whatever it held before, so confirming would
    // tell the player this id is on their clipboard while something else still is.
    if (!(await copyToClipboard(transactionId))) {
      return;
    }

    setCopied(true);
    setCopyCount((count) => count + 1);
  };

  return (
    <div
      className={clsx("transaction-table__cell-component", "transaction-table__cell-component--transactionId")}
      {...props}
    >
      {transactionId && (
        <>
          <input
            className={clsx("transaction-table__cell-content", "transaction-table__cell-content--input")}
            value={inputValue}
            readOnly
          />
          <div className="transaction-table__cell-content">
            {!pendingValue && (
              <CopyConfirmation
                message={t("ui.actions.copySuccess", undefined, "Copied")}
                show={copied}
                onDismiss={() => setCopied(false)}
                delayMs={CONFIRMATION_DWELL_MS}
                // Without this a repeat copy inside the dwell inherits the first one's remaining
                // time, so the popover vanishes early on a click the player just made.
                restartToken={copyCount}
                // One cell per transaction row: announcing here would give the page a live region
                // per row, growing with every page of history, for a control the button's own
                // label already describes.
                announce={false}
                data-testid="transaction-id-copy-confirmation"
              >
                <button
                  className={clsx("transaction-table__cell-content", "transaction-table__cell-content--copy-button")}
                  type="button"
                  onClick={() => void copyAndConfirm()}
                  aria-label={t("ui.actions.copy")}
                >
                  <Icon
                    name="copy"
                    size={14}
                  />
                </button>
              </CopyConfirmation>
            )}
            {!pendingValue && referenceUrl && (
              <a
                className={clsx("transaction-table__cell-content", "transaction-table__cell-content--link")}
                href={referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {
                  <Icon
                    name="link"
                    size={14}
                  />
                }
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export const MemoizedTransactionColumnTransactionIdComponent = React.memo(WalletTransactionColumnTransactionIdComponent);

/**
 * @TableComponent - Table header info - Wallet Transaction
 *
 */

interface InfoIconProps extends React.HTMLAttributes<HTMLDivElement> {
  variant: IconName;
  "data-testid"?: string;
}

export const InfoIcon: React.FC<InfoIconProps> = ({ className, variant, "data-testid": dataTestId, ...props }) => {
  return (
    <div
      className={clsx("transaction-info-icon", className)}
      data-testid={dataTestId}
      {...props}
    >
      <Icon
        name={variant}
        size={14}
        data-testid={dataTestId && `${dataTestId}-glyph`}
      />
    </div>
  );
};
