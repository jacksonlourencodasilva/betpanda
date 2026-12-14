import { forwardRef, ElementType, HTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

export type TitleSize = "2xs" | "xs" | "s" | "m" | "l" | "xl" | "2xl";

export type TitleProps = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  /** Size step from the title typography scale. */
  size: TitleSize;
  /**
   * Element to render. Defaults to `span`: titles are UI labels rather than
   * document headings, so they carry no heading semantics unless the caller
   * opts in via `as`.
   */
  as?: ElementType;
  className?: string;
  children?: ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
};

/**
 * Title typography atom.
 *
 * Applies the `.typography-title-{size}` scale class — the tighter, UI-title
 * side of the scale (card titles, section labels), distinct from document
 * `Heading`s.
 */
export const Title = forwardRef<HTMLElement, TitleProps>(({ size, as: Component = "span", className, children, ...props }, ref) => (
  <Component
    ref={ref}
    className={clsx(`typography-title-${size}`, className)}
    {...props}
  >
    {children}
  </Component>
));

Title.displayName = "Title";

export default Title;
