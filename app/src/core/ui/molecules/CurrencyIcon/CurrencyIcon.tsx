import { CurrencyDefinition } from "../../../../http/protocol";
import "./CurrencyIcon.scss";

export interface CurrencyIconProps {
  /** Currency code to use as the icon symbol. */
  code: CurrencyDefinition["code"];
  /** Accessible label for the icon. When omitted the icon is treated as decorative (aria-hidden). */
  "aria-label"?: string;
  /** Test ID for QA automation */
  "data-testid"?: string;
}

export const CurrencyIcon = ({ code, "aria-label": ariaLabel, "data-testid": dataTestId }: CurrencyIconProps) => {
  return (
    <div
      className="currency-icon"
      data-testid={dataTestId}
    >
      <i
        className={`currency-icon currency-icon-${code?.toLowerCase()}`}
        aria-label={ariaLabel}
        role={ariaLabel ? "img" : undefined}
        aria-hidden={ariaLabel ? undefined : "true"}
      />
    </div>
  );
};

CurrencyIcon.displayName = "CurrencyIcon";
