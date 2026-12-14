import moment from "moment";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Redirect } from "react-router";
import { Header, Table, TableRow } from "../../core/ui/organisms/Table";
import { GenericUnPagedListResponse, PaymentMediumProjection, PaymentStatus, PaymentType } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { Status } from "../../journey/UserJourneyReducer";
import { getCurrencyDefinitions } from "../../selectors/settings-selectors";
import { getActiveCurrency, getLoggedIn } from "../../selectors/user-selectors";
import "./styles/Transaction.scss";
import { Big } from "big.js";
import { usePrevious } from "../../user/ui/utils";
import { getAmountClass, getStatus, getTypeTranslation } from "../TransactionUtils";
import TransactionInformationModal from "./TransactionInformationModal";
import {
  InfoIcon,
  MemoizedTransactionCellAmountComponent,
  MemoizedTransactionCellReferenceComponent,
  MemoizedTransactionCellTimeStampComponent,
  MemoizedTransactionCellTransactioComponent,
  MemoizedTransactionCellTypeComponent,
  MemoizedTransactionColumnCancelComponent,
  MemoizedTransactionColumnTransactionIdComponent,
  TableStatusAndPaginations,
} from "./TransactionRowComponents";
import WithdrawCancellation from "./WithdrawCancellation";

type TransactionViewModel = {
  type: { type: PaymentType; translations: string; class: string };
  status: { name: string; classname: string; transactionInformation: (type: "status" | "transactionId" | undefined) => void };
  cancel: { cancelPayment: () => void; hasAction: boolean };
  timeStamp: string;
  reference: string | number;
  transactionId?: { transactionId: number | string; referenceUrl: string; status: PaymentStatus | string };
  amount: { amount: number | string; currency: string; status: PaymentStatus | string };
};

const transactionStatusRequest = [
  PaymentStatus.COMPLETED,
  PaymentStatus.CANCELED,
  PaymentStatus.FAILED,
  PaymentStatus.FAILED_PERMANENTLY,
  PaymentStatus.PENDING,
  PaymentStatus.RESOLVED,
  PaymentStatus.INITIATED,
  PaymentStatus.SETTLING,
];

/**
 *
 * @Todo - Fix translation for status labels.
 */
export default function WalletTransactions() {
  const userLoggedIn = useSelector(getLoggedIn);
  const activeCurrency = useSelector(getActiveCurrency);
  const previousCurrency = usePrevious(activeCurrency);
  const currencyDefinitions = useSelector(getCurrencyDefinitions);
  const [proceedCancellation, setProceedCancellation] = useState<{ proceed: boolean; paymentId: number } | undefined>(undefined);
  const [showTransactionInformation, setShowTransactionInformation] = useState<{ type: "status" | "transactionId" | undefined; active: boolean }>({
    type: undefined,
    active: false,
  });
  const toggleTransactionInformationModal = (type: "status" | "transactionId" | undefined) => {
    setShowTransactionInformation((p) => ({ type: type, active: !p.active }));
  };

  const [asyncStatus, setAsyncStatus] = useState<Status>(Status.NONE);
  const [pagination, setPagination] = useState({ offset: 0, limit: 20 });
  const [hasMore, setHasMore] = useState(false);

  const [paymentTransactions, setPaymentTransactions] = useState<GenericUnPagedListResponse<PaymentMediumProjection>>({ items: undefined });

  const findCurrencyDefinition = (code: string) => currencyDefinitions.find((c) => c.code == code);
  const formatByFractionalDigits = (amount: number, code: string) => {
    const fractionalDigits = findCurrencyDefinition(code)?.fractionalDigits;
    return new Big(amount).toFixed(fractionalDigits);
  };

  const handlePagination = () => {
    setPagination((prev) => ({ ...prev, offset: prev.offset + prev.limit }));
  };

  const resetTransactions = () => {
    setPagination({ offset: 0, limit: 20 });
    setPaymentTransactions({ items: undefined, paged: undefined });
    setHasMore(false);
  };

  // Callers that reset `pagination` in the same tick still hold the pre-reset offset in this
  // closure, so they pass the offset they want explicitly rather than relying on it.
  const getTransactions = useCallback(
    async (requestedOffset?: number) => {
      const offset = requestedOffset ?? pagination.offset;
      setAsyncStatus(Status.LOADING);
      try {
        const response = await new Promise<GenericUnPagedListResponse<PaymentMediumProjection>>((resolve, reject) => {
          getContainer()
            .getTransactionService()
            .listPaymentsTransactions({ listRequest: { ...pagination, offset }, statuses: transactionStatusRequest, currency: activeCurrency?.code })
            .then(resolve)
            .catch(reject);
        });

        const page = response.items ?? [];

        if (offset === 0) {
          setPaymentTransactions({ items: page, paged: response.paged });
        } else {
          setPaymentTransactions((p) => ({ items: [...(p.items ?? []), ...page], paged: response.paged }));
        }
        // The endpoint returns no paging metadata, so a full page is the only signal another one may exist.
        setHasMore(page.length === pagination.limit);
        setAsyncStatus(Status.DONE);
      } catch (err) {
        setAsyncStatus(Status.ERROR);
      }
    },
    [pagination, activeCurrency],
  );

  // Callback function to refresh transactions after successful cancellation
  const onCancellationSuccess = useCallback(() => {
    resetTransactions();
    getTransactions(0);
  }, [getTransactions]);

  useEffect(() => {
    if (paymentTransactions.items == undefined || activeCurrency !== previousCurrency) {
      getTransactions();
    }
    return () => {
      resetTransactions();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCurrency]);

  useEffect(() => {
    if (pagination.offset !== 0) {
      getTransactions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination]);

  const generateReferenceUrl = (cryptoTxReference: string, currency: string) => {
    const explorerUrls = {
      BTC: "https://live.blockcypher.com/btc/tx/",
      mBTC: "https://live.blockcypher.com/btc/tx/",
      uBTC: "https://live.blockcypher.com/btc/tx/",
      SAT: "https://live.blockcypher.com/btc/tx/",
      DOGE: "https://live.blockcypher.com/doge/tx/",
      ETH: "https://etherscan.io/tx/",
      mETH: "https://etherscan.io/tx/",
      LTC: "https://live.blockcypher.com/ltc/tx/",
      mLTC: "https://live.blockcypher.com/ltc/tx/",
      SOL: "https://explorer.solana.com/tx/",
      TRX: "https://tronscan.org/#/transaction/",
      BUSD: "https://bscscan.com/tx/",
      BNB: "https://bscscan.com/tx/",
    } as const;

    return explorerUrls[currency as keyof typeof explorerUrls] ? `${explorerUrls[currency as keyof typeof explorerUrls]}${cryptoTxReference}` : "";
  };

  const requestCancellation = async (id: number) => {
    setProceedCancellation({ paymentId: id, proceed: true });
  };

  const closeCancellationModal = () => setProceedCancellation(undefined);

  const hasTransactions = paymentTransactions.items !== undefined && paymentTransactions.items?.length > 0;

  const isCryptoCurrency = activeCurrency?.cryptoCurrency;

  const mapTransactionToViewModel = useCallback(
    (transaction: PaymentMediumProjection): TransactionViewModel => {
      const {
        type = PaymentType.DEPOSIT,
        created = new Date(),
        status = PaymentStatus.PLACEHOLDER,
        id = 0,
        cryptoTxReference = "",
        amount = 0,
        isCancellable = false,
        currency = "USD",
      } = transaction || {};

      const referenceUrl = generateReferenceUrl(cryptoTxReference, currency);
      const formattedTimeStamp = moment(created).format("MMM DD, YYYY, h:mm A");
      const formattedStatus = getStatus(status);
      const formattedAmount = formatByFractionalDigits(amount, currency);
      const isPositiveAmountClass = getAmountClass(Number(formattedAmount));

      const transactionViewModel: TransactionViewModel = {
        type: { type, translations: getTypeTranslation(type), class: isPositiveAmountClass },
        cancel: { cancelPayment: () => requestCancellation(id), hasAction: isCancellable },
        timeStamp: formattedTimeStamp,
        status: { name: formattedStatus.translation, classname: formattedStatus.classname, transactionInformation: toggleTransactionInformationModal },
        reference: id,
        amount: {
          amount: type === PaymentType.WITHDRAWAL ? `-${formattedAmount}` : formattedAmount,
          currency,
          status,
        },
      };

      if (isCryptoCurrency) {
        transactionViewModel.transactionId = {
          referenceUrl,
          transactionId: cryptoTxReference,
          status,
        };
      }

      return transactionViewModel;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [requestCancellation, generateReferenceUrl, isCryptoCurrency],
  );

  const transactionColumnLabels: Record<string, Header> = {
    type: { name: t("transactions.transaction_wallet_table.type") },
    status: {
      name: t("transactions.transaction_wallet_table.status"),
      component: (
        <InfoIcon
          variant="questionMark"
          onClick={() => toggleTransactionInformationModal("status")}
          data-testid="transaction-status-info"
        />
      ),
    },
    reference: { name: t("transactions.transaction_wallet_table.reference") },
    transactionId: {
      name: t("transactions.transaction_wallet_table.transaction_id"),
      component: (
        <InfoIcon
          variant="questionMark"
          onClick={() => toggleTransactionInformationModal("transactionId")}
          data-testid="transaction-id-info"
        />
      ),
    },
    amount: { name: t("transactions.transaction_wallet_table.amount") },
  };

  const columnComponents = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type: (key: string, value: any) => (
      <MemoizedTransactionCellTypeComponent
        key={key}
        value={value}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cancel: (key: string, value: any) => (
      <MemoizedTransactionColumnCancelComponent
        key={key}
        value={value}
        onClick={value.cancelPayment}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    timeStamp: (key: string, value: any) => (
      <MemoizedTransactionCellTimeStampComponent
        key={key}
        value={value}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    status: (key: string, value: any) => (
      <MemoizedTransactionCellTransactioComponent
        key={key}
        value={value}
        onClick={() => value.transactionInformation("status")}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reference: (key: string, value: any) => (
      <MemoizedTransactionCellReferenceComponent
        key={key}
        value={value}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    transactionId: (key: string, value: any) => (
      <MemoizedTransactionColumnTransactionIdComponent
        key={key}
        value={value}
        onClick={value.action}
      />
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    amount: (key: string, value: any) => (
      <MemoizedTransactionCellAmountComponent
        key={key}
        value={value}
      />
    ),
  };

  const filtredTransactionColumnLabels: Record<string, Header> = useMemo(() => {
    return isCryptoCurrency ? transactionColumnLabels : Object.fromEntries(Object.entries(transactionColumnLabels).filter(([key]) => key !== "transactionId"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, isCryptoCurrency]);

  const filtredColumnComponents = useMemo(() => {
    return isCryptoCurrency ? columnComponents : Object.fromEntries(Object.entries(columnComponents).filter(([key]) => key !== "transactionId"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, isCryptoCurrency]);

  if (!userLoggedIn) {
    return <Redirect to={"/"} />;
  }

  return (
    <>
      <Table
        data-testid="wallet-transactions-table"
        headers={filtredTransactionColumnLabels}
        className={`wallet-transaction-table ${isCryptoCurrency ? "isCrypto" : "isFiat"}`}
      >
        {paymentTransactions.items?.map((data: PaymentMediumProjection) => {
          return (
            <TableRow
              key={data.id}
              data-testid={`wallet-transaction-row-${data.id}`}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              columnComponents={filtredColumnComponents as any}
              columnData={mapTransactionToViewModel(data)}
              className="wallet-transaction"
            />
          );
        })}
        <TableStatusAndPaginations
          status={asyncStatus}
          handlePagination={handlePagination}
          hasTransactions={hasTransactions}
          hasMore={hasMore}
          activeCurrency={{ name: activeCurrency?.name, code: activeCurrency?.code }}
        />
      </Table>
      {showTransactionInformation.active && (
        <TransactionInformationModal
          show={showTransactionInformation.active}
          type={showTransactionInformation.type}
          onHide={toggleTransactionInformationModal}
        />
      )}
      <WithdrawCancellation
        paymentId={proceedCancellation?.paymentId}
        isOpen={proceedCancellation?.proceed}
        onHide={closeCancellationModal}
        onSuccess={onCancellationSuccess}
      />
    </>
  );
}
