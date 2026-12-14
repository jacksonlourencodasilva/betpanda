import QRCode from "qrcode";
import { ReactNode, useEffect, useState } from "react";

export type QrCodeState = { status: "pending" } | { status: "ready"; dataUrl: string } | { status: "failed" };

/** How much of the code can be lost and still read: L, M, Q and H recover about 7, 15, 25 and 30%. */
export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";

/**
 * Encodes a value as a PNG data URL. A generation failure is a terminal state rather than a retry:
 * the encoder only rejects on input it can never encode.
 */
export const useQrCode = (value: string, errorCorrectionLevel?: QrErrorCorrectionLevel): QrCodeState => {
  const [state, setState] = useState<QrCodeState>({ status: "pending" });

  useEffect(() => {
    // Guards against a resolution arriving for a value that has already been replaced.
    let current = true;

    const encode = async (): Promise<void> => {
      try {
        const dataUrl = errorCorrectionLevel ? await QRCode.toDataURL(value, { errorCorrectionLevel }) : await QRCode.toDataURL(value);
        if (current) {
          setState({ status: "ready", dataUrl });
        }
      } catch {
        if (current) {
          setState({ status: "failed" });
        }
      }
    };

    setState({ status: "pending" });
    void encode();

    return () => {
      current = false;
    };
  }, [value, errorCorrectionLevel]);

  return state;
};

/** A code is a link or a button, never both, so a caller cannot pass an action that would be ignored. */
type QrCodeTarget =
  | {
      /** Makes the code a link that opens in a new tab. */
      href?: string;
      onClick?: never;
    }
  | {
      href?: never;
      /** Makes the code a button; receives the rendered PNG as a data URL. */
      onClick?: (dataUrl: string) => void;
    };

export type QrCodeProps = QrCodeTarget & {
  /** The text the code encodes. */
  value: string;
  /** Raised when something is drawn over the code; the encoder's default otherwise. */
  errorCorrectionLevel?: QrErrorCorrectionLevel;
  /** Accessible name of the link or button. */
  label?: string;
  /** Alt text of the image; empty by default because a QR code is not describable. */
  alt?: string;
  /** Applied to the outermost element. */
  className?: string;
  /** Drawn beside the image, and only once the image exists, such as a mark laid over its centre. */
  children?: ReactNode;
  "data-testid"?: string;
};

/**
 * A scannable image of a value, optionally a link or a button. Renders nothing until the image
 * exists, so an interactive wrapper never lands in the tab order with nothing to show.
 */
export const QrCode = ({
  value,
  href,
  onClick,
  errorCorrectionLevel,
  label,
  alt = "",
  className,
  children,
  "data-testid": testId,
}: QrCodeProps): JSX.Element | null => {
  const qrCode = useQrCode(value, errorCorrectionLevel);

  if (qrCode.status !== "ready") {
    return null;
  }

  // An interactive code carries the class and test id on its link or button, a plain one on the image.
  const interactive = Boolean(href || onClick);
  const image = (
    <img
      alt={alt}
      src={qrCode.dataUrl}
      className={interactive ? undefined : className}
      data-testid={interactive ? undefined : testId}
    />
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={label}
        className={className}
        data-testid={testId}
      >
        {image}
        {children}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        aria-label={label}
        className={className}
        data-testid={testId}
        onClick={() => onClick(qrCode.dataUrl)}
      >
        {image}
        {children}
      </button>
    );
  }

  return children ? (
    <>
      {image}
      {children}
    </>
  ) : (
    image
  );
};
