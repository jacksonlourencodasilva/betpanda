import clsx from "clsx";
import ActionButton from "../../atoms/ActionButton/ActionButton";
import { Icon } from "../../atoms/Icon/Icon";
import "./gameCloseButton.scss";

type GameCloseButtonProps = {
  onClose: () => void;
  // Optional: when set, the button positions itself fixed at the top-right of the
  // viewport. Used by the loading + login screens. The in-game mobile shell
  // ({@link MobileGameView}) keeps the variant unset and lets the parent header
  // own layout.
  variant?: "overlay";
  "data-testid": string;
};

function GameCloseButton({ onClose, variant, "data-testid": dataTestId }: GameCloseButtonProps) {
  return (
    <div
      className={clsx("game-close-button", { "game-close-button--overlay": variant === "overlay" })}
      data-testid={dataTestId}
    >
      <ActionButton
        className="game-close-button__button"
        onClick={onClose}
        data-testid={`${dataTestId}-button`}
      >
        <Icon
          className="game-close-button__icon"
          name="close"
        />
      </ActionButton>
    </div>
  );
}

export default GameCloseButton;
