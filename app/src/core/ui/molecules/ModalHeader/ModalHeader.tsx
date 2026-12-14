import { t } from "../../../../i18n";
import Button from "../../atoms/Button/Button";
import { Icon, IconName } from "../../atoms/Icon/Icon";
import Title from "../../atoms/Title/Title";
import "./ModalHeader.scss";

interface ModalHeaderProps {
  /**
   * Optional icon name displayed before the title
   */
  icon?: IconName;
  /**
   * Optional title text displayed in the header
   */
  title?: string;
  /**
   * Callback function triggered when the close button is clicked
   */
  onClick: () => void;
  /** Test ID for QA automation */
  "data-testid": string;
}

/**
 * ModalHeader component
 *
 * A reusable header component for modals that displays a title, optional icon, and a close button.
 * Follows atomic design principles - this is a basic building block for modal components.
 *
 * Features:
 * - Optional title text
 * - Optional icon displayed before the title
 * - Close button with icon on the right side
 * - Flexbox layout for proper alignment
 *
 * @example
 * ```tsx
 * // Basic usage with title and close handler
 * <ModalHeader title="User Profile" onClick={handleClose} />
 *
 * // With icon
 * <ModalHeader title="User Profile" icon="profile" onClick={handleClose} />
 *
 * // Title only
 * <ModalHeader title="Settings" onClick={handleClose} />
 * ```
 */
export const ModalHeader = ({ icon, title, onClick, "data-testid": dataTestId }: ModalHeaderProps): JSX.Element => {
  return (
    <div
      className="v2-modal-header"
      data-testid={dataTestId}
    >
      {(icon || title) && (
        <div className="v2-modal-header__content">
          {icon && (
            <Icon
              name={icon}
              size={16}
              className="v2-modal-header__icon"
            />
          )}
          {title && (
            <Title
              size="s"
              className="v2-modal-header__title"
            >
              {title}
            </Title>
          )}
        </div>
      )}
      <Button
        id="modal-close-btn"
        variant="icon"
        onClick={onClick}
        aria-label={t("common.close", undefined, "Close")}
        className="v2-modal-header__close-button"
        data-testid={`${dataTestId}-close-button`}
      >
        <Icon
          name="close"
          size={12}
        />
      </Button>
    </div>
  );
};
export default ModalHeader;
