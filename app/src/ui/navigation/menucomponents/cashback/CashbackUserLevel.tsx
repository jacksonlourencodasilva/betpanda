import React from "react";
import { Link } from "react-router-dom";
import { t } from "../../../../i18n";
import { LevelProgressBar } from "@/core/ui/atoms/LevelProgressBar/LevelProgressBar";

interface CashbackUserLevelProps {
  nextLevelPercentage?: number;
  "data-testid": string;
}

export default function CashbackUserLevel({ nextLevelPercentage, "data-testid": dataTestId }: CashbackUserLevelProps): React.ReactElement {
  return (
    <div data-testid={dataTestId}>
      <div className="verify-account pb-1">
        <Link to={"/account/vip-level"}>{t("cashback.cashbackButton.userLevelLink")}</Link> {t("cashback.cashbackButton.userLevelText")}
      </div>
      {nextLevelPercentage !== undefined && (
        <LevelProgressBar
          percentage={nextLevelPercentage}
          data-testid={`${dataTestId}-progress-bar`}
        />
      )}
    </div>
  );
}
