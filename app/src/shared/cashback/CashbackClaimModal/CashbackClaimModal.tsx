import { Modal } from "react-bootstrap";
import { Button } from "@/core/ui/atoms/Button/Button";
import { Heading } from "@/core/ui/atoms/Heading/Heading";
import { Icon } from "@/core/ui/atoms/Icon/Icon";
import { Text } from "@/core/ui/atoms/Text/Text";
import { CashbackType } from "@/http/protocol";
import { t } from "@/i18n";
import { useAppSelector } from "@/RootReducer";
import { getCurrencyDefinitionByCode } from "@/selectors/settings-selectors";
import { capitalizedNounFor, namespaceFor } from "@/shared/cashback/cashbackCopy";
import CurrencyFormatter from "@/utils/CurrencyFormatter";
import "./CashbackClaimModal.scss";

interface CashbackClaimModalProps {
  show: boolean;
  amount: number;
  currencyCode: string;
  type: CashbackType;
  onClose: () => void;
}

export const CashbackClaimModal = ({ show, amount, currencyCode, type, onClose }: CashbackClaimModalProps): JSX.Element => {
  const currency = useAppSelector((app) => getCurrencyDefinitionByCode(app, currencyCode));
  const formattedAmount = CurrencyFormatter.formatWithSymbolExact(currency, amount);
  const namespace = namespaceFor(type);
  const claimedFallback = `${capitalizedNounFor(type)} claimed`;

  return (
    <Modal
      show={show}
      onHide={onClose}
      centered
      dialogClassName="cashback-claim-modal"
    >
      <div className="cashback-claim-modal__header">
        <Button
          variant="icon"
          className="cashback-claim-modal__close-button"
          aria-label={t(`${namespace}.claim-modal.dismiss`, undefined, "Close dialog")}
          data-testid="cashback-claim-modal-close"
          onClick={onClose}
        >
          <Icon
            name="close"
            size={16}
            className="cashback-claim-modal__close-icon"
          />
        </Button>
      </div>
      <div className="cashback-claim-modal__body">
        <Icon
          name="cashbackCoin"
          size={56}
          className="cashback-claim-modal__hero-icon"
        />
        <Heading
          size="s"
          className="cashback-claim-modal__title"
        >
          {t(`${namespace}.claim-modal.title`, undefined, claimedFallback)}
        </Heading>
        <Text
          size="m"
          className="cashback-claim-modal__message"
        >
          {t(`${namespace}.claim-modal.body`, { amount: formattedAmount }, "{{amount}} has been credited to your account.")}
        </Text>
        <Button
          variant="cta"
          size="medium"
          className="cashback-claim-modal__close-cta"
          onClick={onClose}
          data-testid="cashback-claim-modal-dismiss"
        >
          {t(`${namespace}.claim-modal.close`, undefined, "Close")}
        </Button>
      </div>
    </Modal>
  );
};
