import { InputHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";
import Input from "../Input/Input";

/* Styles */
import "./InputSwitch.scss";

/**
 * Props for the InputSwitch atom component.
 * Follows WAI-ARIA switch pattern for binary on/off controls.
 */
export type InputSwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  /**
   * Additional CSS class names.
   */
  className?: string;

  /**
   * Whether the switch is checked.
   */
  checked?: boolean;

  /** Test ID for QA automation */
  "data-testid"?: string;
};

export const InputSwitch = forwardRef<HTMLInputElement, InputSwitchProps>(({ className, checked, "data-testid": dataTestId, ...rest }, ref) => {
  return (
    <div
      className={clsx(className, "v2-input-switch")}
      data-testid={dataTestId}
    >
      <Input
        ref={ref}
        type="checkbox"
        role="switch"
        aria-checked={checked === true ? "true" : "false"}
        className={clsx("v2-input-switch__input")}
        checked={checked}
        data-testid={dataTestId ? `${dataTestId}-input` : undefined}
        {...rest}
      />
      <span className={clsx("v2-input-switch__track")} />
      <span className={clsx("v2-input-switch__thumb")} />
    </div>
  );
});

InputSwitch.displayName = "InputSwitch";

export default InputSwitch;
