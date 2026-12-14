import { forwardRef, ButtonHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";
import "./ActionButton.scss";

export type ButtonVariant = "primary" | "secondary" | "error";
export type ButtonSize = "small" | "medium";

export type ActionButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  /**
   * Additional CSS class names
   */
  className?: string;
  /**
   * Button variant style (primary, secondary, error)
   */
  variant?: ButtonVariant;
  /**
   * Button size (small, medium)
   */
  size?: ButtonSize;
  /**
   * Button content - typically Icon and text
   */
  children: ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
};

const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(({ className, variant = "primary", size = "medium", children, ...props }, ref) => {
  const sizeClass = `v2-action-button--${size}`;
  const variantClass = `v2-action-button--${variant}`;

  return (
    <button
      type="button"
      ref={ref}
      className={clsx("v2-action-button", variantClass, sizeClass, className)}
      {...props}
    >
      {children}
    </button>
  );
});

ActionButton.displayName = "ActionButton";

export default ActionButton;
