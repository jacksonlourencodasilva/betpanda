import { forwardRef, ElementType, HTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

export type TextSize = "xs" | "s" | "m" | "l" | "xl";

export type TextProps = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  /** Size step from the paragraph typography scale. */
  size: TextSize;
  /** Render the bold paragraph variant (`.typography-paragraph-bold-{size}`). */
  bold?: boolean;
  /** Element to render. Defaults to `p`. */
  as?: ElementType;
  className?: string;
  children?: ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
  /**
   * Associates the text with a form control. Only meaningful when `as` is a
   * `label` — `HTMLAttributes` covers the generic element props but not the
   * label-specific ones.
   */
  htmlFor?: string;
};

/**
 * Body-text typography atom.
 *
 * Applies the `.typography-paragraph-{size}` scale class, or the
 * `.typography-paragraph-bold-{size}` variant when `bold` is set.
 */
export const Text = forwardRef<HTMLElement, TextProps>(({ size, bold = false, as: Component = "p", className, children, ...props }, ref) => (
  <Component
    ref={ref}
    className={clsx(bold ? `typography-paragraph-bold-${size}` : `typography-paragraph-${size}`, className)}
    {...props}
  >
    {children}
  </Component>
));

Text.displayName = "Text";

export default Text;
