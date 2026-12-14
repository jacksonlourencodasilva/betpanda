import { Big } from "big.js";
import moment from "moment";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Redirect } from "react-router";
import { Header, Table, TableRow } from "../../core/ui/organisms/Table";
import { PlayerTransaction, PlayerTransactionsResponse, Product } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { Status } from "../../journey/UserJourneyReducer";
import { getCurrencyDefinitions } from "../../selectors/settings-selectors";
import { getActiveCurrency, getLoggedIn } from "../../selectors/user-selectors";
import { usePrevious } from "../../user/ui/utils";
import { getAmountClass, getCasinoType } from "../TransactionUtils";
import {
  MemoizedTransactionAmountComponent,
  MemoizedTransactionTypeComponent,
  TableStatusAndPaginations,
  TransactionAmount,
  TransactionReference,
  TransactionRefernceComponent,
  TransactionTypes,
} from "./TransactionRowComponents";

export interface FilteredTransaction {
  gameProvider?: string;
  gameStudio?: string;
  casinoGameTitle?: string;
  transactionType?: string;
  amount?: number;
  currencyCode?: string;
  fractionalDigits?: number;
  providerMaskedName?: string;
  timestamp?: Date;
  reference?: string;
}

type TransactionToViewModel = {
  type?: TransactionTypes & { class: string };
  reference?: TransactionReference;
  amount?: TransactionAmount;
};

export default function CasinoTransactions() {
  const userLoggedIn = useSelector(getLoggedIn);
  const activeCurrency = useSelector(getActiveCurrency);
  const previousCurrency = usePrevious(activeCurrency);
  const currencyDefinitions = useSelector(getCurrencyDefinitions);

  const [asyncStatus, setAsyncStatus] = useState<Status>(Status.NONE);
  const [pagination, setPagination] = useState({ offset: 0, limit: 20 });
  const [hasMore, setHasMore] = useState(false);

  const [transactions, setTransactions] = useState<{ items: FilteredTransaction[] | undefined }>({
    items: undefined,
  });

  const handlePagination = () => {
    setPagination((prev) => ({ ...prev, offset: prev.offset + prev.limit }));
  };

  const findCurrencyDefinition = (code: string) => currencyDefinitions.find((c) => c.code == code);
  const formatByFractionalDigits = (amount: number, code: string) => {
    const fractionalDigits = findCurrencyDefinition(code)?.fractionalDigits;
    return new Big(amount).toFixed(fractionalDigits);
  };

  const filterTransactions = (transactions: PlayerTransaction[]): FilteredTransaction[] => {
    return transactions.map(({ amount, attributes, providerMaskedName, id, timestamp }) => ({
      gameProvider: attributes?.["GAME_PROVIDER"],
      gameStudio: attributes?.["GAME_STUDIO"],
      casinoGameTitle: attributes?.["CASINO_GAME_TITLE"],
      transactionType: attributes?.["CASINO_TRANSACTION_TYPE"],
      amount: amount?.amount,
      currencyCode: amount?.currencyCode,
      fractionalDigits: amount?.fractionalDigits,
      providerMaskedName,
      timestamp,
      reference: id?.toString(),
    }));
  };

  const getTransactions = async () => {
    setAsyncStatus(Status.LOADING);
    try {
      const transactions = await new Promise<PlayerTransactionsResponse>((resolve, reject) => {
        getContainer()
          .getTransactionService()
          .listTransactions({ ...pagination, currency: activeCurrency?.code, type: Product.CASINO })
          .then(resolve)
          .catch(reject);
      });

      const page = transactions.transactions ?? [];

      if (pagination.offset === 0) {
        setTransactions({
          items: filterTransactions(page),
        });
      } else {
        setTransactions((p) => ({
          items: [...(p.items ?? []), ...filterTransactions(page)],
        }));
      }
      // The endpoint returns no paging metadata, so a full page is the only signal another one may exist.
      setHasMore(page.length === pagination.limit);
      setAsyncStatus(Status.DONE);
    } catch (err) {
      setAsyncStatus(Status.ERROR);
    }
  };

  const resetTransactions = () => {
    setPagination({ offset: 0, limit: 20 });
    setTransactions({ items: undefined });
    setHasMore(false);
  };

  useEffect(() => {
    if (transactions.items == undefined || activeCurrency !== previousCurrency) getTransactions();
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

  const hasTransactions = transactions.items !== undefined && transactions.items?.length > 0;

  const mapTransactionToViewModel = useCallback(
    (transaction: FilteredTransaction): TransactionToViewModel => {
      const money = { currencyCode: transaction.currencyCode, fractionalDigits: transaction.fractionalDigits, amount: transaction.amount };
      const amount = formatByFractionalDigits(transaction.amount ?? 0, transaction.currencyCode ?? "eur");
      const isPositveAmountClass = getAmountClass(Number(amount));
      const formattedTimeStamp = moment(transaction.timestamp).format("MMM DD, YYYY, h:mm A");
      return {
        type: {
          product: t("transactions.casino"),
          type: getCasinoType(transaction.transactionType, money),
          game: transaction.casinoGameTitle,
          timeStamp: formattedTimeStamp,
          class: isPositveAmountClass,
        },
        reference: { reference: transaction.reference },
        amount: { amount: amount, currency: transaction.currencyCode },
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getCasinoType],
  );

  const transactionColumnLabels: Record<string, Header> = useMemo(
    () => ({
      type: { name: t("transactions.transaction_wallet_table.type") },
      reference: { name: t("transactions.transaction_wallet_table.reference") },
      amount: { name: t("transactions.transaction_wallet_table.amount") },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const columnComponents = useMemo(
    () => ({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      type: (key: string, value: any) => (
        <MemoizedTransactionTypeComponent
          key={key}
          value={value}
          identifier={key}
        />
      ),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      reference: (key: string, value: any) => (
        <TransactionRefernceComponent
          key={key}
          value={value}
          identifier={key}
        />
      ),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      amount: (key: string, value: any) => (
        <MemoizedTransactionAmountComponent
          key={key}
          value={value}
          identifier={key}
        />
      ),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  if (!userLoggedIn) {
    return <Redirect to={"/"} />;
  }

  return (
    <div>
      <Table
        data-testid="casino-transactions-table"
        headers={transactionColumnLabels}
        className="generic-table casino-transaction-table"
      >
        {transactions.items?.map((data, idx) => {
          return (
            <TableRow
              key={idx}
              data-testid={`casino-transaction-row-${idx}`}
              columnComponents={columnComponents}
              columnData={mapTransactionToViewModel(data)}
              className="casino-transaction"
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
    </div>
  );
}
