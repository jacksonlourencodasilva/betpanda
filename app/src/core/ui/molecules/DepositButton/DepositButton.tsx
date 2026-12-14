import { useDispatch } from "react-redux";
import { showCashier } from "../../../../payments/DepositActions";
import { t } from "../../../../i18n";
import Button from "../../atoms/Button/Button";
import { useCallback } from "react";

interface DepositButtonProps {
  className?: string;
  label?: string;
  "data-testid": string;
}

function DepositButton({ className, label, "data-testid": dataTestId }: DepositButtonProps) {
  const fallbackLabel = t("global.depositButton");
  const dispatch = useDispatch();

  const handleClick = useCallback(() => {
    dispatch(showCashier(true));
  }, [dispatch]);

  return (
    <Button
      variant="cta"
      size="small"
      // eslint-disable-next-line react/no-unknown-property
      ph-autocapture="true"
      // eslint-disable-next-line react/no-unknown-property
      ph-autocapture-event="deposit"
      className={className}
      onClick={handleClick}
      data-testid={dataTestId}
    >
      {label ?? fallbackLabel}
    </Button>
  );
}
export default DepositButton;
