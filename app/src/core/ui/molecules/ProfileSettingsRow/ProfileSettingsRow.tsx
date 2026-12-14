import React from "react";
import clsx from "clsx";

export interface ProfileSettingsRowProps {
  /**
   * Label for the setting (shown next to the toggle).
   */
  label: React.ReactNode;
  /**
   * Optional help text shown below the label.
   */
  helpText?: React.ReactNode;
  /**
   * ID for the toggle control (used for label htmlFor and accessibility).
   */
  id: string;
  /**
   * Optional ID for the help element (for aria-describedby on the control).
   */
  helpId?: string;
  /**
   * Additional CSS class names on the row (e.g. "compact").
   */
  className?: string;
  /**
   * The toggle/switch control (e.g. InputSwitch or legacy .switch markup).
   */
  children: React.ReactNode;
  /** Test ID for QA automation */
  "data-testid": string;
}

/**
 * Reusable profile settings row: label + help text + control.
 * Matches the profile settings layout (row account-page-row).
 */
export function ProfileSettingsRow({
  label,
  helpText,
  id,
  helpId,
  className = "",
  children,
  "data-testid": dataTestId,
}: ProfileSettingsRowProps): React.ReactElement {
  return (
    <div
      className={clsx("row", "account-page-row", className)}
      data-testid={dataTestId}
    >
      <div className="col-md-6">
        <label htmlFor={id}>{label}:</label>
        {helpText != null && (
          <span
            id={helpId}
            className="help"
          >
            {helpText}
          </span>
        )}
      </div>
      <div className="col-md-6 right">{children}</div>
    </div>
  );
}

ProfileSettingsRow.displayName = "ProfileSettingsRow";
export default ProfileSettingsRow;
