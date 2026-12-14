import { t } from "../i18n";
import { formatDate } from "../utils/date";

interface RewardCardContentProps {
  titleKey: string;
  descriptionKey: string;
  titleOverride?: string;
  descriptionOverride?: string;
  expires?: Date;
  params: Record<string, unknown>;
}

export const RewardCardContent = ({ titleKey, descriptionKey, titleOverride, descriptionOverride, expires, params }: RewardCardContentProps) => (
  <>
    <h4 dangerouslySetInnerHTML={{ __html: t(titleOverride || titleKey, params) }}></h4>
    <span className={"expires"}>
      <i className={"material-icons"}>query_builder</i> {t("bonus.expires")} {formatDate(expires)}
    </span>
    <div
      className={"text"}
      dangerouslySetInnerHTML={{ __html: t(descriptionOverride || descriptionKey, params) }}
    ></div>
  </>
);
