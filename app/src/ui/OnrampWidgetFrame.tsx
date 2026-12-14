import React, { useCallback, useEffect, useRef, useState } from "react";

import { t } from "../i18n";

type WidgetMessage = { type?: string; height?: number };

interface Props {
  url: string;
  className?: string;
  /** True for the Remint widget, which reports its height and a spent reference by postMessage. */
  remint?: boolean;
  /** Fetches a fresh launch URL. The reference in the current one is single-use. */
  onReinit: () => void;
}

/**
 * Hosts an on-ramp widget. Remint's lifecycle handling is opt-in through {@code remint}; without it this
 * is a plain frame sized by the stylesheet, which is what every other provider needs.
 *
 * The Remint reference carried in the URL authorises exactly one buy, so once it is spent the widget
 * cannot start another and says so. Re-initialising on those messages is what keeps a second purchase
 * possible without the player reloading the page.
 *
 * Messages are only honoured when they come from the frame we rendered, on the origin we pointed it at:
 * every window on the page can post here, so neither check alone is enough.
 */
export function OnrampWidgetFrame({ url, className, remint = false, onReinit }: Props): React.ReactElement {
  const frame = useRef<HTMLIFrameElement>(null);
  // Undefined until the widget reports one, so the stylesheet sizes the frame. Every non-Remint widget
  // stays on that path, since only Remint posts a height.
  const [height, setHeight] = useState<number | undefined>(undefined);

  const allowedOrigin = useCallback((): string | null => {
    try {
      return new URL(url).origin;
    } catch {
      return null;
    }
  }, [url]);

  useEffect(() => {
    if (!remint) {
      return;
    }
    const origin = allowedOrigin();
    if (!origin) {
      return;
    }

    const onMessage = (event: MessageEvent): void => {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow) {
        return;
      }
      const message = event.data as WidgetMessage;
      switch (message?.type) {
        case "remint:resize":
          if (typeof message.height === "number" && message.height > 0) {
            setHeight(Math.ceil(message.height));
          }
          break;
        // The player is back on the form or resubmitted a spent reference; either way the current one
        // can no longer start a buy.
        case "remint:close":
        case "remint:refresh":
          onReinit();
          break;
        // Deliberately not re-initialised: the player is paying inside the checkout this would tear down.
        default:
          break;
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [remint, allowedOrigin, onReinit]);

  return (
    <iframe
      ref={frame}
      className={className}
      src={url}
      title={t("cashier.onramp-frame-title", undefined, "Buy crypto")}
      style={height !== undefined ? { height: `${height}px` } : undefined}
      frameBorder={0}
      // Remint's checkout runs inside this frame: without camera its KYC capture cannot take a document,
      // and without payment neither Apple Pay nor Google Pay appears. Every other provider keeps the
      // browser's default, which is what a frame that only renders a widget needs.
      allow={remint ? "accelerometer; autoplay; camera; gyroscope; payment" : undefined}
    />
  );
}

export default OnrampWidgetFrame;
