import { Link } from "react-router-dom";
import { Heading } from "../../core/ui/atoms/Heading/Heading";
import { t } from "../../i18n";
import "./BonusesSection.scss";

/**
 * Points the player to the existing bonus page: a heading and a single link, nothing else.
 */
export function BonusesSection(): JSX.Element {
  return (
    <section
      className="bonuses-section"
      data-testid="bonuses-section"
    >
      <Heading
        as="h5"
        size="2xs"
        className="bonuses-section__title"
      >
        {t("menu.bonus", undefined, "Bonuses & Offers")}
      </Heading>
      <Link
        to="/account/bonus"
        className="bonuses-section__link"
        data-testid="bonuses-section-link"
      >
        {t("rewards-hub.view-bonuses", undefined, "View bonuses")}
      </Link>
    </section>
  );
}
