import React from "react";
import type { ReactNode } from "react";
import { t } from "../../i18n";
import Title from "../../layout/Title";

interface Props {
  type: string;
}

type AllProps = Props;

export class SimplepayPaymentComponent extends React.Component<AllProps> {
  constructor(props: AllProps) {
    super(props);
  }

  renderWithdraw() {
    return (
      <div className="withdraw-title">
        <Title
          animate={true}
          title={`${t("withdraw.provider.simplepay.title")}`}
        />
      </div>
    );
  }

  renderDeposit() {
    return <div>Deposit</div>;
  }

  render(): ReactNode | ReactNode[] {
    if (this.props.type == "withdraw") {
      return this.renderWithdraw();
    }
    if (this.props.type == "deposit") {
      return this.renderDeposit();
    }
  }
}
