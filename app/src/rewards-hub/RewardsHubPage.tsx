import { Heading } from "../core/ui/atoms/Heading/Heading";
import { WidgetSlot } from "../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../core/ui/organisms/Widget/widgetSlotIds";
import { t } from "../i18n";
import { BonusesSection } from "./BonusesSection/BonusesSection";
import { CashbackSection } from "./CashbackSection/CashbackSection";
import { ClaimableRewardsSection } from "./ClaimableRewardsSection/ClaimableRewardsSection";
import { VipProgressSection } from "./VipProgressSection/VipProgressSection";
import "./RewardsHubPage.scss";

export const RewardsHubPage = (): JSX.Element => (
  <div
    className={"content-padding"}
    data-testid="rewards-hub-page"
  >
    <Heading
      as="h4"
      size="xs"
      className="section"
    >
      {t("rewards-hub.title", undefined, "Rewards Hub")}
    </Heading>
    <div className="rewards-hub-page__sections">
      <CashbackSection />
      <ClaimableRewardsSection />
      <VipProgressSection />
      <BonusesSection />
      <WidgetSlot
        slotId={WIDGET_SLOT_IDS.REWARDS_HUB}
        notifyWidgetsOnMount
      />
    </div>
  </div>
);
