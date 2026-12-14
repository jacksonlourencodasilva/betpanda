import clsx from "clsx";
import React, { cloneElement, KeyboardEvent, ReactElement, ReactNode, useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./Tooltip.scss";

/**
 * Whether the browser supports CSS Anchor Positioning. Gates the `portal` opt-in: portalling is
 * only meaningful when anchor positioning is active, and would break the `@supports not (...)`
 * fallback (which positions relative to `.tooltip-anchor`), so we never portal without it.
 */
const supportsAnchorPositioning = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("anchor-name: --x");

interface AnchorProps {
  "aria-describedby"?: string;
  onMouseEnter?: (event: React.MouseEvent) => void;
  onMouseLeave?: (event: React.MouseEvent) => void;
  onFocus?: (event: React.FocusEvent) => void;
  onBlur?: (event: React.FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  tabIndex?: number;
  className?: string;
}

interface TooltipProps {
  /** Tooltip body content. Plain string or any ReactNode. */
  content: ReactNode;
  /** The anchor element the tooltip is attached to. Must accept ref-like props (clone-friendly). */
  children: ReactElement<AnchorProps>;
  /** Unique id for the tooltip element — used for `aria-describedby`. Must be unique per instance. */
  tooltipId: string;
  /** Optional extra class names on the tooltip wrapper. */
  className?: string;
  /**
   * Render the tooltip in a portal at `document.body`. Set this when an ancestor establishes a
   * containing block (a `transform`, `filter`, or clipping `overflow`) that stops anchor
   * positioning from resolving — e.g. the side-menu drawer, where iOS Safari otherwise drops the
   * tooltip to the top of the screen. Only takes effect when the browser supports anchor
   * positioning; otherwise the inline fallback is used. Defaults to `false` (rendered in place).
   */
  portal?: boolean;
}

export const Tooltip = ({ content, children, tooltipId, className, portal = false }: TooltipProps): JSX.Element => {
  const [visible, setVisible] = useState(false);
  // Whether the tooltip ended up above its trigger (position-try: flip-block kicked in). The
  // arrow is anchored to the trigger (the only anchor iOS Safari reliably resolves — it does NOT
  // render a self-anchored arrow), and CSS can't tell a trigger-anchored arrow which way the
  // tooltip flipped, so we measure it and flip the arrow via a class.
  const [flipped, setFlipped] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);

  const show = useCallback((): void => setVisible(true), []);
  const hide = useCallback((): void => setVisible(false), []);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent): void => {
      if (event.key === "Escape" && visible) {
        hide();
      }
    },
    [hide, visible],
  );

  useLayoutEffect(() => {
    if (!visible) return;
    const measure = (): void => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      const tooltip = tooltipRef.current?.getBoundingClientRect();
      if (trigger && tooltip) setFlipped(tooltip.top < trigger.top);
    };
    measure();
    // Re-measure while visible: scroll/resize can change which side the tooltip lands on.
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [visible]);

  const anchor = cloneElement(children, {
    "aria-describedby": tooltipId,
  });

  // Portal only when requested AND supported — portalling would break the non-anchor fallback.
  const shouldPortal = portal && supportsAnchorPositioning;

  // This anchor-name custom property must live on the tooltip element itself: once it is
  // portalled to document.body it no longer inherits it from `.tooltip-anchor`.
  const anchorVars = {
    "--_tooltip-anchor": `--tooltip-${tooltipId}`,
  } as React.CSSProperties;

  const tooltip = (
    <span
      ref={tooltipRef}
      role="tooltip"
      id={tooltipId}
      className={clsx("tooltip", { "tooltip--visible": visible, "tooltip--portal": shouldPortal, "tooltip--flipped": flipped })}
      aria-hidden={!visible}
      style={anchorVars}
    >
      {content}
    </span>
  );

  return (
    <span
      className={clsx("tooltip-anchor", className)}
      style={anchorVars}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={handleKeyDown}
    >
      <span
        ref={triggerRef}
        className="tooltip-trigger"
      >
        {anchor}
      </span>
      {shouldPortal ? createPortal(tooltip, document.body) : tooltip}
    </span>
  );
};

Tooltip.displayName = "Tooltip";
