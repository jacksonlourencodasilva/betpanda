import { useEffect } from "react";
import { useRouteMatch } from "react-router";
import { PaymentBroadcaseMessage } from "../deposit/OpenInNewWindow";
import { t } from "../../i18n";
import "./ExitPayment.scss";

type ExitResult = "success" | "error" | "cancel" | "pending";

const toResult = (param?: string): ExitResult => (param === "success" ? "success" : param === "cancel" ? "cancel" : param === "pending" ? "pending" : "error");

export const ExitPayment = () => {
  const match = useRouteMatch<{ result?: string }>();
  const result = toResult(match.params.result);

  useEffect(() => {
    const status: PaymentBroadcaseMessage["status"] = result === "success" ? "success" : result === "pending" ? "pending" : "error";

    // New-window flow: notify the opener tab so the open cashier can show the result and close.
    try {
      const channel = new BroadcastChannel("exit-payment");
      const msg: PaymentBroadcaseMessage = { type: "payment", status };
      channel.postMessage(msg);
      channel.close();
    } catch (e) {
      e;
    }

    // Iframe flow (defensive): if the provider was embedded, ask the parent cashier to close the
    // frame so this return page never renders the full app inside it.
    if (window.parent !== window.self) {
      try {
        window.parent.postMessage("expay.iframe.close", "*");
      } catch (e) {
        e;
      }
    }
  }, [result]);

  const heading = t(`cashier.payment-exit-${result}`, undefined, `Payment ${result}`);

  return (
    <div className="payment-exit text-center">
      <h2>{heading}</h2>
      <p>{t("cashier.payment-exit-message", undefined, "You can now return to the previous window to continue.")}</p>
    </div>
  );
};
export default ExitPayment;
