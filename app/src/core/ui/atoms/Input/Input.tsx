import { forwardRef, InputHTMLAttributes, HTMLInputTypeAttribute } from "react";
import "./Input.scss";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  /**
   * Additional CSS class names
   */
  className?: string;
  /**
   * HTML <input> `type` (e.g. "text", "email", "url", "number", etc.)
   */
  type?: HTMLInputTypeAttribute;
  /** Test ID for QA automation */
  "data-testid"?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className = "", type = "text", ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={`v2-input ${className}`}
      type={type}
      {...props}
    />
  );
});

Input.displayName = "Input";

export default Input;
