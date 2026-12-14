import { forwardRef, ButtonHTMLAttributes, ReactNode } from "react";
import "./Button.scss";
import clsx from "clsx";

export type ButtonVariant = "cta" | "primary" | "secondary" | "secondary-popup" | "icon";
export type ButtonSize = "small" | "medium";

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  /**
   * Additional CSS class names
   */
  className?: string;
  /**
   * Button variant style (cta, primary, secondary, secondary-popup, icon)
   */
  variant?: ButtonVariant;
  /**
   * Button size (small: 32px height, medium: 40px height - default)
   */
  size?: ButtonSize;
  /**
   * Button content - can be string, ReactNode, components, etc.
   * For icon buttons, pass an Icon component as a child.
   */
  children?: ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
};

/**
 * Base Button atom component
 *
 * A simple, reusable button component that serves as the foundation for more complex button components.
 * Follows atomic design principles - this is a basic building block with no business logic.
 *
 * Features:
 * - Supports multiple visual variants: cta, primary, secondary, secondary-popup, and icon
 * - Supports size variants: small (32px height) and medium (40px height, default)
 * - Icon variant for icon-only buttons with transparent background and hover states
 * - Forward ref support for imperative handles and DOM access
 * - Full HTML button attributes support (onClick, disabled, type, etc.)
 * - Flexbox layout for centered content alignment
 * - CSS custom properties for theme customization
 * - Built-in disabled state styling with reduced opacity
 * - Smooth transitions for hover and active states
 *
 * @example
 * ```tsx
 * // Basic usage with string (defaults to primary variant, medium size)
 * <Button onClick={handleClick}>Click me</Button>
 *
 * // With variant
 * <Button variant="cta" onClick={handleClick}>Submit</Button>
 *
 * // With size
 * <Button variant="secondary" size="small" onClick={handleClick}>Cancel</Button>
 *
 * // Disabled state
 * <Button variant="primary" disabled>Disabled</Button>
 *
 * // Icon-only button
 * <Button variant="icon" onClick={handleClick}>
 *   <Icon name="chevronLeft" />
 * </Button>
 *
 * // With React element
 * <Button variant="primary" onClick={handleClick}>
 *   <span>Custom Content</span>
 * </Button>
 *
 * // With icon and text
 * <Button variant="primary" onClick={handleClick}>
 *   <Icon name="checkmark" /> Submit
 * </Button>
 *
 * // With complex children
 * <Button variant="primary" onClick={handleClick}>
 *   <Icon name="checkmark" /> <span>Submit</span>
 * </Button>
 * ```
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", size = "medium", children, ...props }, ref) => {
  const sizeClass = `v2-button--${size}`;
  const variantClass = `v2-button--${variant}`;

  return (
    <button
      type="button"
      ref={ref}
      className={clsx("v2-button", variantClass, sizeClass, className)}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = "Button";

export default Button;
