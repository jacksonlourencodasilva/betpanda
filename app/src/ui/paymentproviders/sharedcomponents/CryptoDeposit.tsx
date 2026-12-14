import { useId, useState } from "react";
import { connect } from "react-redux";
import { Dispatch } from "redux";
import { Icon } from "../../../core/ui/atoms/Icon/Icon";
import { QrCode } from "../../../core/ui/atoms/QrCode/QrCode";
import { Text } from "../../../core/ui/atoms/Text/Text";
import { CopyConfirmation } from "../../../core/ui/molecules/CopyConfirmation/CopyConfirmation";
import { copyToClipboard } from "../../../core/utils/clipboard";
import { Currency } from "../../../http/protocol";
import { t } from "../../../i18n";
import { initDeposit } from "../../../payments/DepositActions";
import { AppState } from "../../../RootReducer";

/**
 * Longer than the molecule's default: the player is usually leaving for a wallet app rather
 * than watching the screen, so the confirmation has to survive the glance back.
 */
export const DEPOSIT_CONFIRMATION_DELAY_MS = 2000;

/** Which copyable value a confirmation belongs to. */
type CopiedValue = "address" | "tag";

interface Props {
  address: string;
  currencyCode: string;
  currencies?: Currency[];
  code?: string;
  generateNew?: boolean;
  initDeposit?: typeof initDeposit;
  customContext?: Record<string, unknown>;
  minDeposit?: number;
  depositCurrency?: string;
}

export const CryptoDeposit = (props: Props) => {
  let currencyName = "";

  props.currencies &&
    props.currencies.filter((curr) => {
      if (curr.code === props.currencyCode) {
        currencyName = curr.name || "";
      }
    });
  //Remove Micro from currency name
  if (currencyName.toLowerCase().match("micro-")) {
    currencyName = currencyName.toLowerCase().split("micro-").join("");
    currencyName = currencyName.charAt(0).toUpperCase() + currencyName.slice(1);
  }
  //Remove Milli from currency name
  if (currencyName.toLowerCase().match("milli-")) {
    currencyName = currencyName.toLowerCase().split("milli-").join("");
    currencyName = currencyName.charAt(0).toUpperCase() + currencyName.slice(1);
  }

  if (props.customContext?.networkName) {
    currencyName = props.customContext?.networkName as string;
  }
  let currencyCode = props.currencyCode;
  if (props.customContext?.network) {
    currencyCode = props.customContext.network as string;
  }

  let currency = currencyName;
  if (props.customContext?.coinName) {
    currency = props.customContext.coinName as string;
  }

  let network = currencyCode;
  if (props.customContext?.token) {
    network = props.customContext?.token as string;
  } else if (props.customContext?.network) {
    network = props.customContext.network as string;
  }

  // One slot for every copyable value on the view, so an address confirmation and a tag
  // confirmation can never be on screen together telling the player two different things.
  const [copiedValue, setCopiedValue] = useState<CopiedValue | null>(null);
  // One token per copy event; see `restartToken` on CopyConfirmation.
  const [copyCount, setCopyCount] = useState(0);

  // A fixed id would not stay document-unique — another crypto deposit component emits one too,
  // and a duplicate aims the description at whichever address happens to come first in the DOM.
  const addressDescriptionId = useId();
  const tagDescriptionId = useId();

  const copyAndConfirm = async (value: CopiedValue, text: string): Promise<void> => {
    // A refused write leaves the clipboard holding whatever it held before, so nothing on screen
    // may change: confirming would misdescribe the clipboard, and clearing would retract a
    // confirmation that is still true of it.
    if (!(await copyToClipboard(text))) {
      return;
    }

    setCopiedValue(value);
    setCopyCount((count) => count + 1);
  };

  const dismissConfirmation = (): void => setCopiedValue(null);

  // The minimum belongs to the coin actually being deposited, which can differ from the
  // player's wallet currency (currencyCode) when depositing a different coin. Label it with the
  // deposit's own currency so a SOL wallet depositing USDT reads "2 USDT", not "2 SOL".
  const minimumDepositCurrency = props.depositCurrency ?? props.currencyCode;

  return (
    <div className={"crypto-deposit-container"}>
      <Text
        size="l"
        bold
        as="div"
        className={"text"}
      >
        {props.code == "BTC_LIGHTNING" && t("payments.btc-lightning-address", { currencyCode: currencyCode })}
        {props.code != "BTC_LIGHTNING" && t("payments.address", { currencyName: currency, currencyCode: network })}
      </Text>
      {/* Copies the same address as the row below, so the name has to say which control this is —
          two adjacent tab stops announcing the same thing leave no way to choose between them. */}
      <QrCode
        value={props.address}
        className={"crypto-qr-container crypto-copy-target"}
        label={t("payments.copy-deposit-address-qr", undefined, "Copy deposit address from QR code")}
        data-testid="crypto-deposit-qr"
        onClick={() => void copyAndConfirm("address", props.address)}
      />
      {!!props.customContext?.destinationTag && (
        <Text
          size="m"
          bold
          as="span"
          className={"crypto-address-label"}
        >
          {t("payments.deposit-address")}
        </Text>
      )}
      {/* The address confirmation anchors here rather than to the QR code so that copying from
          either affordance produces exactly one popover and one announcement. */}
      <CopyConfirmation
        message={t("forms.address-copied", undefined, "Address Copied!")}
        show={copiedValue === "address"}
        onDismiss={dismissConfirmation}
        delayMs={DEPOSIT_CONFIRMATION_DELAY_MS}
        restartToken={copyCount}
        data-testid="crypto-deposit-address-copied"
      >
        <button
          type="button"
          className={"crypto-address crypto-address-flash crypto-copy-target"}
          aria-label={t("payments.copy-deposit-address", undefined, "Copy deposit address")}
          // A screen-reader user has no other way to tell which of two adjacent copy controls
          // holds which value, and pasting the wrong one into a wallet loses the deposit.
          aria-describedby={addressDescriptionId}
          data-testid="crypto-deposit-address"
          onClick={() => void copyAndConfirm("address", props.address)}
        >
          <Text
            size="s"
            as="span"
            className={"address"}
            id={addressDescriptionId}
            data-testid="crypto-deposit-address-text"
          >
            {props.address}
          </Text>
          {/* Decoration only. The row itself is the control, so a handler here would put one
              control inside another and copy twice per activation. */}
          <i
            className={"copy material-icons"}
            aria-hidden="true"
          >
            content_copy
          </i>
        </button>
      </CopyConfirmation>
      {!!props.customContext?.destinationTag && (
        <>
          <Text
            size="m"
            bold
            as="span"
            className={"crypto-address-label"}
          >
            {t("payments.destination-tag")}
          </Text>
          <CopyConfirmation
            message={t("forms.tag-copied", undefined, "Destination tag copied!")}
            show={copiedValue === "tag"}
            onDismiss={dismissConfirmation}
            delayMs={DEPOSIT_CONFIRMATION_DELAY_MS}
            restartToken={copyCount}
            data-testid="crypto-deposit-tag-copied"
          >
            <button
              type="button"
              className={"crypto-address crypto-address-flash crypto-copy-target"}
              aria-label={t("payments.copy-destination-tag", undefined, "Copy destination tag")}
              aria-describedby={tagDescriptionId}
              data-testid="crypto-deposit-tag"
              // A tag can arrive as a number, and String(undefined) would clipboard the literal "undefined".
              onClick={() => void copyAndConfirm("tag", String(props.customContext?.destinationTag ?? ""))}
            >
              <Text
                size="s"
                as="span"
                className={"address"}
                id={tagDescriptionId}
                data-testid="crypto-deposit-tag-text"
              >
                {props.customContext.destinationTag as string}
              </Text>
              {/* Decoration only. The row itself is the control, so a handler here would put one
                  control inside another and copy twice per activation. */}
              <i
                className={"copy material-icons"}
                data-testid="crypto-deposit-tag-copy"
                aria-hidden="true"
              >
                content_copy
              </i>
            </button>
          </CopyConfirmation>
          <Text
            size="s"
            as="span"
            className={"crypto-address-tag-info"}
          >
            {t("payments.destination-tag-info")}
          </Text>
        </>
      )}
      {props.minDeposit != null && props.minDeposit > 0 && (
        <Text
          size="s"
          as="span"
          className={"crypto-address-tag-info crypto-min-deposit-info"}
        >
          {t("payments.minimum-deposit", undefined, "Minimum deposit")} {props.minDeposit} {minimumDepositCurrency}
        </Text>
      )}
      {props.generateNew && (
        <div>
          <button
            className={"deposit-icon-link"}
            onClick={() => props.initDeposit?.(false)}
          >
            <Icon
              name="lightning"
              size={20}
            />
            <span>{t("payments.generate-new-address")}</span>
          </button>
        </div>
      )}
    </div>
  );
};

const mapStateToProps = (app: AppState) => {
  return {
    currencies: app.user.user && app.user.user.currencies,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    initDeposit: (generateNewAddress: boolean) => dispatch(initDeposit(generateNewAddress) as any),
  };
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default connect(mapStateToProps, mapDispatchToProps)(CryptoDeposit as any) as any;
