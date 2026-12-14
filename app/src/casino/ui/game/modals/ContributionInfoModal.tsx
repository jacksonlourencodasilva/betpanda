import React from "react";
import { Modal } from "react-bootstrap";
import { t } from "../../../../i18n";

interface Props {
  // Contribution factor in [0,1]; undefined means not applicable/unknown
  contributionFactor?: number;
  // Max wager cap in display string (already formatted), optional
  maxWagerDisplay?: string;
  // Optional user limit amount to combine into a single modal
  userLimitAmount?: number;
  onBackToLobby: () => void;
  onContinue: () => void;
}

export default function ContributionInfoModal(props: Props) {
  const { contributionFactor, maxWagerDisplay, userLimitAmount } = props;

  const hasContribution = contributionFactor !== undefined;
  const isExcluded = hasContribution && (contributionFactor ?? 0) <= 0;
  const isReduced = hasContribution && !isExcluded && (contributionFactor as number) < 1;

  const contributionLine = () => {
    if (!hasContribution) {
      return null;
    }

    if (isExcluded) {
      return (
        <p className={"contribution-modal__line--primary"}>
          {t("casino.contribution-info.excluded", undefined, "This game contributes 0% to your active bonus")}
        </p>
      );
    }

    const percent = Math.round(((contributionFactor as number) ?? 0) * 100);

    return (
      <p className={"contribution-modal__line--primary"}>
        {t(
          isReduced ? "casino.contribution-info.reduced" : "casino.contribution-info.full",
          { percent },
          `This game contributes ${percent}% to your active bonus`,
        )}
      </p>
    );
  };

  const showWagerCap = !!maxWagerDisplay && !(hasContribution && isExcluded);
  const wagerCapLine = showWagerCap ? (
    <p className={"contribution-modal__line--secondary"}>
      {t("casino.contribution-info.wager-cap", { max: maxWagerDisplay }, `A wager cap applies to this game: max stake ${maxWagerDisplay}`)}
    </p>
  ) : null;

  const userLimitLine =
    userLimitAmount && userLimitAmount > 0 ? (
      <p className={"contribution-modal__line--secondary"}>
        {t(
          "casino.user-limit-info",
          { amount: Number(userLimitAmount).toFixed(2) },
          `You have a game limit of €${Number(userLimitAmount).toFixed(2)} (EUR value) on this game`,
        )}
      </p>
    ) : null;

  return (
    <Modal
      show={true}
      onHide={props.onContinue}
      aria-labelledby="contained-modal-title-vcenter"
      centered
      size="lg"
    >
      <Modal.Header
        closeButton
        className={"contribution-modal__header"}
      >
        <Modal.Title className={"contribution-modal__title"}>{t("casino.contribution-info.title", undefined, "Contribution information")}</Modal.Title>
      </Modal.Header>
      <Modal.Body className={"contribution-modal__body"}>
        {contributionLine()}
        {wagerCapLine}
        {userLimitLine}
      </Modal.Body>
      <Modal.Footer>
        <a
          className={"btn btn-primary"}
          onClick={props.onBackToLobby}
        >
          {t("casino.back-to-lobby")}
        </a>
        <a
          className={"btn btn-cta"}
          onClick={props.onContinue}
        >
          {t("common.continue")}
        </a>
      </Modal.Footer>
    </Modal>
  );
}
