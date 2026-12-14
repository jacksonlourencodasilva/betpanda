import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { t } from "../../i18n";
import Loader from "../../layout/Loader";
import { initDeposit, resetDeposit } from "../../payments/DepositActions";
import { selectMethod } from "../../payments/PaymentsActions";
import { ContextStatus, PaymentStateStatus } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import { getDepositCryptoCurrenciesMethods, getMethods } from "../../selectors/payments-selectors";
import { getActiveCurrency } from "../../selectors/user-selectors";
import ChooseAmount from "../../ui/deposit/ChooseAmount";
import { OpenInNewWindow } from "../../ui/deposit/OpenInNewWindow";
import CryptoDeposit from "../../ui/paymentproviders/sharedcomponents/CryptoDeposit";
import "./CryptoMethods.scss";
import { CryptoSelects } from "./CryptoSelects";

interface CryptoDepositMethodsProps {
  groupName?: string;
  isKycRequirementsNotMet?: boolean;
}

const CryptoDepositMethods: React.FC<CryptoDepositMethodsProps> = ({ groupName, isKycRequirementsNotMet }) => {
  const dispatch = useDispatch();
  const [showAmountInput, setShowAmountInput] = useState(false);
  const methods = useSelector((state: AppState) => getMethods(state));
  const activeSiteCurrency = useSelector((state: AppState) => getActiveCurrency(state));
  const deposit = useSelector((state: AppState) => state.payments.deposit);
  const [loadingNetwork, setLoadingNetwork] = useState(false);
  const activeMethod = deposit.activeMethod;
  const depositDialog = deposit.depositDialog;
  const depositStatus = deposit.status;
  const contextStatus = deposit.depositContextStatus;
  const depositCryptoCurrencyMethods = useSelector((state: AppState) => getDepositCryptoCurrenciesMethods(state));
  const isCryptoActiveCurrency = activeSiteCurrency?.cryptoCurrency ?? false;
  const options = isCryptoActiveCurrency ? depositCryptoCurrencyMethods : (methods?.filter((m) => m.group === groupName) ?? []);

  const onConfirmAmount = () => {
    setShowAmountInput(false);
    setLoadingNetwork(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(initDeposit() as any);
  };

  const onNetworkChange = async (networkCode: string | undefined, selectedMethodCode: string | undefined) => {
    if (!networkCode || !activeSiteCurrency?.code) return;

    setLoadingNetwork(true);
    const selectedMethodCopy = { ...options.find((m) => m.code === selectedMethodCode) };
    const selectedNetwork = selectedMethodCopy.networks?.find((n) => n.code === networkCode);
    // Because of the next hack, we need to save the original method code to send it as the currency code when changing to a non-active user crypto currency.
    const originalMethodCode = selectedMethodCopy.code;
    // This is a hack because on crypto currencies we have split up methods(SOL) and networks(ETH). We need to send in method + network(SOL_ETH).
    selectedMethodCopy.code = networkCode;
    selectedMethodCopy.amountRequired = selectedNetwork?.amountRequired;

    if (isCryptoActiveCurrency) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await dispatch(selectMethod(selectedMethodCopy, originalMethodCode) as any);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await dispatch(selectMethod(selectedMethodCopy, activeSiteCurrency?.code) as any);
    }

    if (selectedNetwork?.amountRequired) {
      setShowAmountInput(true);
      setLoadingNetwork(false);
      return;
    }

    setShowAmountInput(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await dispatch(initDeposit() as any);
    setLoadingNetwork(false);
  };

  const onMethodChange = async (methodCode: string | undefined) => {
    if (!methodCode || !activeSiteCurrency?.code) return;
    setShowAmountInput(false);
    dispatch(resetDeposit());
  };

  return (
    <>
      <div
        className="group-specific-methods"
        role="region"
      >
        <div className="method-selector">
          <CryptoSelects
            groupMethods={options}
            onMethodChange={onMethodChange}
            onNetworkChange={onNetworkChange}
            initialValue={activeMethod?.code}
            latestUsedMethodCode={isCryptoActiveCurrency ? activeSiteCurrency?.code : options.find((m) => m.isLatest || m.isLatestCryptoDeposit)?.code}
          />
        </div>

        {!isKycRequirementsNotMet && contextStatus !== ContextStatus.ERROR && (
          <>
            {showAmountInput && (
              <div className="crypto-amount-input">
                <ChooseAmount
                  inputMode="decimal"
                  handleOnClick={() => onConfirmAmount()}
                />
              </div>
            )}
            {!showAmountInput && depositDialog?.iframeUrl && depositDialog.openInNewWindow && (
              <div className="crypto-hosted-page">
                <OpenInNewWindow url={depositDialog.iframeUrl} />
              </div>
            )}
            {!showAmountInput && depositDialog?.customContext?.address ? (
              <CryptoDeposit
                address={depositDialog.customContext.address}
                code={activeMethod?.code}
                customContext={depositDialog.customContext}
                currencyCode={activeSiteCurrency?.code || ""}
                decimals={activeSiteCurrency?.fractionalDigits || 0}
                warningText={t("payments.maxDecimalsWarning")}
                generateNew={activeMethod?.canReuseAddress}
                minDeposit={deposit.depositContext?.minDeposit}
                depositCurrency={depositDialog.payment?.currency}
              />
            ) : (
              loadingNetwork && (
                <div className="crypto-group-methods-loader-container">
                  <Loader />
                </div>
              )
            )}
          </>
        )}
      </div>
      {!isKycRequirementsNotMet && contextStatus === ContextStatus.ERROR && (
        <div className="contextError">
          <p
            className="text-danger"
            style={{ textAlign: "center" }}
          >
            {t("deposit.context-error")}
          </p>
        </div>
      )}
      {!isKycRequirementsNotMet && depositStatus === PaymentStateStatus.DEPOSIT_ERROR_INITIALIZING && (
        <div className={"deposit-content"}>
          <p
            className="text-danger"
            style={{ textAlign: "center" }}
          >
            {t("deposit.context-error")}
          </p>
        </div>
      )}
    </>
  );
};

export default CryptoDepositMethods;
