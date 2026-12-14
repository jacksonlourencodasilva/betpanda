import { Icon } from "../../../core/ui/atoms/Icon/Icon";
import { t } from "../../../i18n";

/** The button that opens the side menu in the absolute layout. */
export function HamburgerIcon({ onClick }: { onClick: () => void }): JSX.Element {
  return (
    <button
      className={"hamburger-bars"}
      onClick={onClick}
      aria-label={t("menu.open-menu", undefined, "Open menu")}
      data-testid="header-open-menu"
    >
      <Icon name="materialMenu" />
    </button>
  );
}
