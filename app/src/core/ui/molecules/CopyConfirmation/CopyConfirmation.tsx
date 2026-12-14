import { ReactElement, useEffect, useId, useRef, useState } from "react";
import { OverlayTrigger, Popover } from "react-bootstrap";
import { Text } from "../../atoms/Text/Text";
import "./CopyConfirmation.scss";

/** Default time the confirmation stays visible before it dismisses itself. */
export const COPY_CONFIRMATION_DELAY_MS = 1500;

/**
 * Gap between emptying the live region and refilling it. Long enough that assistive
 * technology observes two distinct mutations rather than coalescing them into one,
 * short enough to stay well inside the briefest dwell any consumer configures.
 */
const ANNOUNCEMENT_RESET_MS = 100;

export interface CopyConfirmationProps {
  /** Confirmation text shown in the popover and announced to assistive technology. */
  message: string;
  /** Controlled visibility. The consumer sets this true after a copy. */
  show: boolean;
  /** Called when the confirmation has auto-dismissed, so the consumer can reset its state. */
  onDismiss: () => void;
  /** How long the confirmation stays up. */
  delayMs?: number;
  /**
   * Bump this per copy event to restart the dwell and re-announce. Without it, a copy
   * performed while the confirmation is already up inherits the first copy's remaining
   * time and is announced only once.
   */
  restartToken?: string | number;
  /**
   * Whether to mount the live region that announces the confirmation. Assistive technology
   * observes every live region on the page for mutations, so a component repeated per row
   * of a list should opt out and leave announcing to the page that owns the list.
   */
  announce?: boolean;
  /** Test ID for QA automation, applied to the popover. */
  "data-testid": string;
  /** The trigger element the popover anchors to. */
  children: ReactElement;
}

/**
 * Transient "copied to clipboard" confirmation anchored to its trigger.
 *
 * Visibility is fully owned by the consumer: it flips `show` on after a copy and
 * resets it in `onDismiss` when the confirmation has timed out. Keeping the single
 * source of truth outside the component means several triggers can share one piece
 * of state without their confirmations disagreeing about what is on screen.
 *
 * @example
 * ```tsx
 * const [copied, setCopied] = useState(false);
 * const [copyCount, setCopyCount] = useState(0);
 *
 * <CopyConfirmation
 *   message={t("wallet.address-copied", undefined, "Address copied")}
 *   show={copied}
 *   onDismiss={() => setCopied(false)}
 *   restartToken={copyCount}
 *   data-testid="wallet-address-copied"
 * >
 *   <button
 *     type="button"
 *     onClick={() => {
 *       setCopied(true);
 *       setCopyCount((count) => count + 1);
 *     }}
 *   >
 *     Copy
 *   </button>
 * </CopyConfirmation>
 * ```
 */
export const CopyConfirmation = ({
  message,
  show,
  onDismiss,
  delayMs = COPY_CONFIRMATION_DELAY_MS,
  restartToken,
  announce = true,
  "data-testid": dataTestId,
  children,
}: CopyConfirmationProps): JSX.Element => {
  // react-bootstrap wires the overlay's a11y attributes from this id, so instances
  // mounted side by side (one per copyable field) must not share it.
  const popoverId = `copy-confirmation-${useId()}`;

  // Read the callback through a ref so an inline arrow from the consumer — a new
  // identity on every parent render — cannot restart the dismissal window and keep
  // the confirmation up indefinitely.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  // `restartToken` is a dependency rather than a value: a repeat copy leaves `show`
  // already true, so the token is the only thing that can tell this effect to drop
  // the in-flight timer and give the newest confirmation its full dwell.
  useEffect(() => {
    if (!show) {
      return;
    }

    const timer = window.setTimeout(() => onDismissRef.current(), delayMs);

    return () => window.clearTimeout(timer);
  }, [show, delayMs, restartToken]);

  // Assistive technology announces a live region when its text *changes*, so repeating
  // an identical message is silent unless the region is emptied and refilled. A
  // keyboard-only user re-activating a copy control has no visual flash to fall back
  // on, and silence there reads as a control that did nothing.
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (!show) {
      setAnnouncement("");

      return;
    }

    setAnnouncement("");
    const timer = window.setTimeout(() => setAnnouncement(message), ANNOUNCEMENT_RESET_MS);

    return () => window.clearTimeout(timer);
  }, [show, message, restartToken]);

  const popover = (
    <Popover
      id={popoverId}
      className="copy-confirmation-popover"
      data-testid={dataTestId}
    >
      <div className="copy-confirmation">
        <Text
          size="s"
          className="copy-confirmation__text"
        >
          {message}
        </Text>
      </div>
    </Popover>
  );

  return (
    <>
      <OverlayTrigger
        show={show}
        placement="top"
        trigger={[]}
        overlay={popover}
      >
        {children}
      </OverlayTrigger>
      {/*
        The live region stays mounted with empty content while hidden. Screen readers
        do not reliably announce a region that enters the DOM at the same moment its
        text does, and `aria-describedby` on the trigger is not announced on appear.
      */}
      {announce && (
        <span
          role="status"
          className="visually-hidden"
        >
          {announcement}
        </span>
      )}
    </>
  );
};
