import { forwardRef, ElementType, HTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

export type HeadingSize = "2xs" | "xs" | "s" | "m" | "l" | "xl" | "2xl" | "3xl";

export type HeadingProps = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  /** Size step from the heading typography scale. */
  size: HeadingSize;
  /**
   * Element to render. Defaults to `h2`; set it to the heading level that fits
   * the document outline (the visual size is controlled by `size`, not the tag).
   */
  as?: ElementType;
  className?: string;
  children?: ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
};

/**
 * Heading typography atom.
 *
 * Applies the `.typography-heading-{size}` scale class. Visual size (`size`) is
 * decoupled from the semantic element (`as`) so the document outline can be
 * correct independent of appearance.
 */
export const Heading = forwardRef<HTMLElement, HeadingProps>(({ size, as: Component = "h2", className, children, ...props }, ref) => (
  <Component
    ref={ref}
    className={clsx(`typography-heading-${size}`, className)}
    {...props}
  >
    {children}
  </Component>
));

Heading.displayName = "Heading";

export default Heading;
