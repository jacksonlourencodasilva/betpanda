import { ReactNode } from "react";
import { Modal } from "react-bootstrap";
import { MenuCloseButton } from "../ui/navigation/Menu";
import { BrandA } from "../ui/buttons/buttons";
import { t } from "../i18n";

interface RewardClaimedModalProps {
  onDismiss: () => void;
  onPlay: () => void;
  playLabel: string;
  playDisabled?: boolean;
  children: ReactNode;
}

export function RewardClaimedModal({ onDismiss, onPlay, playLabel, playDisabled, children }: RewardClaimedModalProps): JSX.Element {
  return (
    <Modal
      dialogClassName={"action-dialog action-dialog--stacked"}
      show={true}
      data-testid="reward-claimed-modal"
    >
      <Modal.Header>
        <div
          className={"menu-close"}
          onClick={onDismiss}
          data-testid="reward-claimed-modal-close"
        >
          <MenuCloseButton />
        </div>
      </Modal.Header>
      <Modal.Body>
        {children}
        <div className={"actions"}>
          <BrandA
            className={"btn btn-cta"}
            onClick={onPlay}
            disabled={playDisabled}
            data-testid="reward-claimed-modal-play"
          >
            {playLabel}
          </BrandA>
          <BrandA
            className={"btn btn-secondary-popup"}
            onClick={onDismiss}
            data-testid="reward-claimed-modal-dismiss"
          >
            {t("rewards.claim-dialog.close")}
          </BrandA>
        </div>
      </Modal.Body>
    </Modal>
  );
}
