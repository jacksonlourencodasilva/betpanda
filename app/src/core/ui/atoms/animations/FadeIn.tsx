import React, { forwardRef } from "react";
import clsx from "clsx";
import "./FadeIn.scss";

export interface FadeInProps {
  /** Content to fade in */
  children: React.ReactNode;
  /** Additional CSS class names */
  className?: string;
  /** Animation duration in milliseconds (default: 500) */
  duration?: number;
  /** Whether to start the fade-in animation (default: false) */
  startAnimation?: boolean;
  /** Whether to show immediately without animation */
  showImmediate?: boolean;
  /** Test ID for QA automation */
  "data-testid"?: string;
}

/**
 * FadeIn atom component
 *
 * A simple wrapper component that applies a fade-in animation to its children.
 * This component is part of the animations atom collection, which contains
 * reusable animation components.
 *
 * @example
 * ```tsx
 * <FadeIn>
 *   <div>This will fade in</div>
 * </FadeIn>
 * ```
 */
export const FadeIn = forwardRef<HTMLDivElement, FadeInProps>(
  ({ children, className = "", duration = 500, startAnimation = false, showImmediate = false, "data-testid": dataTestId }, ref) => {
    return (
      <div
        ref={ref}
        data-testid={dataTestId}
        className={clsx(
          "v2-fade-in",
          {
            "v2-fade-in--immediate": showImmediate,
            "v2-fade-in--active": startAnimation,
          },
          className,
        )}
        style={{ animationDuration: `${duration}ms` }}
      >
        {children}
      </div>
    );
  },
);

FadeIn.displayName = "FadeIn";

export default FadeIn;
