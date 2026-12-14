import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { WithdrawPermitted } from "../../http/protocol";
import { t } from "../../i18n";
import Loader from "../../layout/Loader";
import { selectMethod } from "../../payments/PaymentsActions";
import { ContextStatus, WithdrawPhase, WithdrawStateStatus } from "../../payments/PaymentsReducer";
import { resetWithdrawContext } from "../../payments/WithdrawActions";
import { AppState } from "../../RootReducer";
import { getMethods, getWithdrawCryptoCurrenciesMethods } from "../../selectors/payments-selectors";
import { getActiveCurrency } from "../../selectors/user-selectors";
import { BrandLink } from "../../ui/buttons/buttons";
import CryptoChillWithdraw from "../../ui/paymentproviders/CryptoChillWithdrawPayment";
import { CryptoSelects } from "./CryptoSelects";
import "./CryptoMethods.scss";

interface CryptoWithdrawMethodsProps {
  groupName?: string;
  handleClickOk?: () => void;
  phase?: WithdrawPhase;
  hideCashier?: () => void;
  isKycRequirementsNotMet?: boolean;
}

const CryptoWithdrawMethods: React.FC<CryptoWithdrawMethodsProps> = ({ groupName, handleClickOk, phase, hideCashier, isKycRequirementsNotMet }) => {
  const dispatch = useDispatch();
  const methods = useSelector((state: AppState) => getMethods(state));
  const activeSiteCurrency = useSelector((state: AppState) => getActiveCurrency(state));
  const activeMethod = useSelector((state: AppState) => state.payments.withdraw.activeMethod);
  const withdraw = useSelector((state: AppState) => state.payments.withdraw);
  const [loadingNetwork, setLoadingNetwork] = useState(false);
  const contextStatus = withdraw.withdrawContextStatus;
  const withdrawStatus = withdraw.status;
  const permitted = withdraw.withdrawContext?.permitted;
  const withdrawCryptoCurrencyMethods = useSelector((state: AppState) => getWithdrawCryptoCurrenciesMethods(state));
  const isCryptoActiveCurrency = activeSiteCurrency?.cryptoCurrency ?? false;
  const options = isCryptoActiveCurrency ? withdrawCryptoCurrencyMethods : (methods?.filter((m) => m.group === groupName) ?? []);

  const onNetworkChange = async (networkCode: string | undefined, selectedMethodCode: string | undefined) => {
    if (!networkCode || !activeSiteCurrency?.code) return;

    setLoadingNetwork(true);
    const selectedMethodCopy = { ...options.find((m) => m.code === selectedMethodCode) };
    // Because of the next hack, we need to save the original method code to send it as the currency code when changing to a non-active user crypto currency.
    const originalMethodCode = selectedMethodCopy.code;
    // This is a hack because on crypto currencies we have split up methods(SOL) and networks(ETH). We need to send in method + network(SOL_ETH).
    selectedMethodCopy.code = networkCode;

    if (isCryptoActiveCurrency) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await dispatch(selectMethod(selectedMethodCopy, originalMethodCode) as any);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await dispatch(selectMethod(selectedMethodCopy, activeSiteCurrency.code) as any);
    }
    setLoadingNetwork(false);
  };

  const onMethodChange = async (methodCode: string | undefined) => {
    if (!methodCode || !activeSiteCurrency?.code) return;
    dispatch(resetWithdrawContext());
  };

  if (permitted === WithdrawPermitted.DEPOSITS_WAITING_TO_CLEAR || permitted === WithdrawPermitted.REQUEST_ALREADY_OPEN) {
    const errorMessage =
      permitted === WithdrawPermitted.REQUEST_ALREADY_OPEN ? t("withdraw.context-error.REQUEST_ALREADY_OPEN") : t("withdraw.waiting-for-deposit");
    return (
      <>
        <div className="alert alert-danger">{errorMessage}</div>
      </>
    );
  }
  if (permitted === WithdrawPermitted.BONUS_ACTIVE) {
    return (
      <>
        <div className={"alert alert-danger"}>{t(`withdraw.context-error.BONUS_ACTIVE`)}</div>
        <BrandLink
          to={"/account/bonus"}
          onClick={() => hideCashier?.()}
          className={"btn btn-primary full-width"}
        >
          {t("withdraw.go-to-bonuses")}
        </BrandLink>
      </>
    );
  }

  return (
    <>
      <div
        className="group-specific-methods"
        role="region"
      >
        {phase !== WithdrawPhase.CONFIRM_WITHDRAW && phase !== WithdrawPhase.WITHDRAW_RESPONSE && (
          <div className="method-selector">
            <CryptoSelects
              groupMethods={options}
              onMethodChange={onMethodChange}
              onNetworkChange={onNetworkChange}
              initialValue={activeMethod?.code}
              latestUsedMethodCode={isCryptoActiveCurrency ? activeSiteCurrency?.code : options.find((m) => m.isLatest || m.isLatestCryptoWithdraw)?.code}
            />
          </div>
        )}
        {contextStatus !== ContextStatus.ERROR && !isKycRequirementsNotMet && (
          <>
            {activeMethod?.code && !loadingNetwork ? (
              <CryptoChillWithdraw
                withdraw={withdraw}
                handleClickOk={handleClickOk}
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
      {contextStatus === ContextStatus.ERROR && !isKycRequirementsNotMet && (
        <div className="contextError">
          <p
            className="text-danger"
            style={{ textAlign: "center" }}
          >
            {t("deposit.context-error")}
          </p>
        </div>
      )}
      {contextStatus === ContextStatus.ERROR && withdrawStatus === WithdrawStateStatus.WITHDRAW_ERROR_INITIALIZING && !isKycRequirementsNotMet && (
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

export default CryptoWithdrawMethods;
