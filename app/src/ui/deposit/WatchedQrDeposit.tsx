import { ReactNode } from "react";
import { Payment } from "../../http/protocol";
import { useAppDispatch } from "../../RootReducer";
import { fetchBalance } from "../../user/UserActions";
import { QrDepositOutcome } from "./QrDepositOutcome";
import { useQrDepositStatus } from "./useQrDepositStatus";

interface WatchedQrDepositProps {
  payment?: Payment;
  /** The provider's QR, shown until the deposit has an outcome to show instead. */
  children: ReactNode;
}

/** A QR deposit that follows its payment's status and refreshes the balance once the deposit may have been credited. */
export const WatchedQrDeposit = ({ payment, children }: WatchedQrDepositProps): JSX.Element => {
  const dispatch = useAppDispatch();
  const { projection, checkingStopped } = useQrDepositStatus(payment, () => void dispatch(fetchBalance()));
  return (
    <QrDepositOutcome
      payment={payment}
      projection={projection}
      checkingStopped={checkingStopped}
    >
      {children}
    </QrDepositOutcome>
  );
};
