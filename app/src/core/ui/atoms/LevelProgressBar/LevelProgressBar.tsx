import { t } from "../../../../i18n";
import "./LevelProgressBar.scss";

export interface LevelProgressBarProps {
  percentage: number;
  "data-testid"?: string;
}

export function LevelProgressBar({ percentage, "data-testid": dataTestId }: LevelProgressBarProps): JSX.Element {
  const clamped = Math.round(Math.min(Math.max(percentage, 0), 100));

  return (
    <div
      className="level-progress-bar"
      role="progressbar"
      aria-label={t("user.level-progress-label", {}, "Level progress")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      data-testid={dataTestId}
    >
      <div
        className="level-progress-bar__fill"
        style={{ width: `${clamped}%` }}
        data-testid={dataTestId ? `${dataTestId}-fill` : undefined}
      />
      <span
        className="level-progress-bar__label"
        data-testid={dataTestId ? `${dataTestId}-label` : undefined}
      >
        {clamped}&nbsp;%
      </span>
    </div>
  );
}
