import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { t } from "../../i18n";
import { showCashier } from "../../payments/DepositActions";

export interface PaymentBroadcaseMessage {
  type: "payment" | "auth";
  status: "none" | "success" | "error" | "pending";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context?: any;
}

export const OpenInNewWindow = (props: { url?: string; callback?: (msg: PaymentBroadcaseMessage) => void }) => {
  const dispatch = useDispatch();
  const [status, setStatus] = useState("none");

  const url = props.url;
  useEffect(() => {
    const listener = (e: MessageEvent) => {
      if (e.data) {
        const data = e.data as PaymentBroadcaseMessage;

        if (data.type == "payment" && (data.status == "success" || data.status == "error" || data.status == "pending")) {
          setStatus(data.status);
        } else if (data.type == "auth" && data.context.provider == "maya") {
          setStatus(data.status);

          if (props.callback) {
            props.callback(data);
          }
        }
      }
    };

    try {
      const channel = new BroadcastChannel("exit-payment");
      channel.addEventListener("message", listener);

      return () => {
        channel.removeEventListener("message", listener);
      };
    } catch (e) {
      e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      className={"open-in-new-window"}
      data-testid="open-in-new-window"
    >
      {status == "none" && (
        <a
          className={"btn btn-cta large full-width"}
          href={url}
          target={"_blank"}
          rel="noreferrer"
          data-testid="open-in-new-window-link"
        >
          {t("cashier.continue-in-new-window")}
        </a>
      )}
      {status == "success" && (
        <a
          className={"btn btn-cta large full-width"}
          onClick={() => dispatch(showCashier(false))}
          target={"_blank"}
          data-testid="open-in-new-window-success"
        >
          {t("cashier.payment-success")}
        </a>
      )}
      {status == "error" && (
        <div
          className={"alert alert-danger"}
          data-testid="open-in-new-window-error"
        >
          {t("cashier.payment-error")}
        </div>
      )}
      {status == "pending" && (
        <div
          className={"alert alert-info"}
          data-testid="open-in-new-window-pending"
        >
          {t("cashier.payment-pending")}
        </div>
      )}
    </div>
  );
};
