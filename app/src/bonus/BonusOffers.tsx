import React, { useEffect, useState } from "react";
import { RequestState } from "./BonusReducer";
import "./BonusPage.scss";
import { Modal } from "react-bootstrap";
import { connect } from "react-redux";
import UFO from "../assets/cow_ufo.png";
import { BonusOffer, CurrencyDefinition, DepositRewardType, UserBonusView } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { AppState, useAppDispatch } from "../RootReducer";
import Translator from "../Translator";
import { AccountCard } from "../ui/AccountUI";
import { BrandA } from "../ui/buttons/buttons";
import { ButtonSpinner } from "../ui/ButtonSpinner";
import { ConfirmButton } from "../ui/ConfirmButton";
import { MenuCloseButton } from "../ui/navigation/Menu";
import { setActiveCurrency } from "../user/UserActions";
import { formatDate } from "../utils/date";
import { clearRequestStatusState, fetchBonusInfo, setDisplayTermsForBonusConfigId } from "./BonusActions";
import { DEPOSIT_REWARD_ID_OFFSET, getIconFromProduct } from "./NextBonuses";

interface Props {
  offers: BonusOffer[];
  claim: (id?: number) => Promise<UserBonusView>;
  claimOfferStatus?: RequestState;
  claimErrorMessage?: string;
  activeCurrency: string;
  fetchBonusInfo: typeof fetchBonusInfo;
  setActiveCurrency(cc: string): typeof setActiveCurrency;
  firstOfferCurrency: string;
}
export const BonusOffers = (props: Props) => {
  const [isClosed, setIsClosed] = useState<boolean>(false);
  const dispatch = useAppDispatch();
  let bonuses: React.ReactNode[] = [];
  bonuses = props.offers
    .filter((o) => (o.bonusConfig || o.depositRewardType) && o.currency == props.activeCurrency)
    .map((o: BonusOffer) => (
      <BonusOfferComponent
        key={o.id}
        o={o}
        claimOfferStatus={props.claimOfferStatus}
        claim={(id?: number) => props.claim && props.claim(id)}
        fetchBonusInfo={props.fetchBonusInfo}
      />
    ));

  const closeError = () => {
    setIsClosed(false);
    dispatch(clearRequestStatusState());
  };

  useEffect(() => {
    if (props.claimOfferStatus === RequestState.ERROR) {
      setIsClosed(true);
    }
  }, [props.claimOfferStatus]);

  return (
    <>
      <Modal
        dialogClassName={"action-dialog"}
        show={isClosed}
      >
        <Modal.Header>
          <div
            className={"menu-close"}
            onClick={() => closeError()}
            data-testid="bonus-error-modal-close-x"
          >
            <MenuCloseButton />
          </div>
        </Modal.Header>
        <Modal.Body>
          <>
            <h4>{t("rewards.claim-dialog.title-error")}</h4>
            <p>{props.claimErrorMessage ?? t("rewards.claim-dialog.text-error")}</p>
            <div className={"actions"}>
              <BrandA
                className={"btn btn-secondary-popup"}
                onClick={() => closeError()}
                data-testid="bonus-error-modal-close"
              >
                {t("rewards.claim-dialog.close")}
              </BrandA>
            </div>
          </>
        </Modal.Body>
      </Modal>
      <h3 className={"section"}>{t("bonus.offers")}</h3>
      {bonuses}
      <div className={"row"}>
        <div className={"col-md-4 offset-4 cancel-container"}>
          {bonuses.length > 1 && (
            <div className="row cancel-all">
              <ConfirmButton
                className={"btn btn-secondary-popup small full-width"}
                onConfirm={async () => {
                  return getContainer()
                    .getUserBonusService()
                    .cancelAllBonusOffers()
                    .then(() => {
                      if (props.fetchBonusInfo) {
                        props.fetchBonusInfo();
                      }
                    });
                }}
                label={t("bonus.cancel-all-offers.button-label")}
                errorText={t("bonus.cancel-all-offers.error-text")}
                confirmText={t("bonus.cancel-all-offers.confirm-text")}
                confirmTitle={t("bonus.cancel-all-offers.confirm-header")}
                customCancelText={t("bonus.cancel-all-offers.custom-cancel-label")}
                icon={<i className={"material-icons"}>do_not_disturb_on</i>}
                data-testid="bonus-cancel-all-btn"
              />
            </div>
          )}
        </div>
      </div>

      <div className={"row notFound-content"}>
        {bonuses.length === 0 && (
          <div className="notFound-wrapper">
            <img
              className={"notFound"}
              src={UFO}
              alt={"Not found"}
              width={511}
              height={900}
            />
            {props.firstOfferCurrency.length > 0 && (
              <>
                <br />
                <p>{t("bonus.bonusOfferOther", { currencyCode: props.firstOfferCurrency })}</p>
                <button
                  onClick={() => {
                    if (typeof props.setActiveCurrency === "function") {
                      props.setActiveCurrency(props.firstOfferCurrency);
                    }
                  }}
                  className="btn btn-primary"
                  data-testid="bonus-offers-switch-currency-btn"
                >
                  {t("bonus.switch-button", { currencyCode: props.firstOfferCurrency })}
                </button>
              </>
            )}
            {props.firstOfferCurrency.length === 0 && <p className={"notFound-text"}>{t("bonus.bonusOffersEmpty")}</p>}
          </div>
        )}
      </div>
    </>
  );
};

interface BonusOfferProps {
  o: BonusOffer;
  currency?: CurrencyDefinition;
  claimOfferStatus?: RequestState;
  claim: (id?: number) => Promise<UserBonusView>;
  fetchBonusInfo: typeof fetchBonusInfo;
}
const BonusOfferImpl = (props: BonusOfferProps) => {
  const dispatch = useAppDispatch();
  const openTerms = () => dispatch(setDisplayTermsForBonusConfigId(o.bonusConfig?.id));

  const o = props.o;
  const [selectedOfferId, setSelectedOfferId] = useState<undefined | number>(undefined);
  const [inProgress, setInProgress] = useState(false);

  if (o.depositRewardType) {
    return (
      <DepositRewardOfferCard
        o={o}
        claim={props.claim}
        claimOfferStatus={props.claimOfferStatus}
        fetchBonusInfo={props.fetchBonusInfo}
      />
    );
  }
  if (!o.bonusConfig) {
    return <div />;
  }
  const b = o.bonusConfig;

  return (
    <AccountCard>
      <div className={"row"}>
        {b.imageUrl && b.imageUrl.trim().length > 0 && (
          <div className={"col-md-2 image"}>
            <div
              className={"bonus-image"}
              style={{ backgroundImage: `url('${b.imageUrl}')` }}
            ></div>
          </div>
        )}
        <div className={"col-md-6 content"}>
          <h4>
            {o.bonusConfig.translations && (
              <Translator
                defaultTranslation={o.bonusConfig.name}
                translations={o.bonusConfig.translations.map((t) => ({ lng: t.language, value: t.name }))}
              />
            )}
          </h4>
          <div className={"text"}>
            {o.bonusConfig.translations && (
              <Translator
                defaultTranslation={o.bonusConfig.summary}
                translations={o.bonusConfig.translations.map((t) => ({ lng: t.language, value: t.summary }))}
              />
            )}
          </div>
          <div className={"expires"}>
            <i className={"material-icons"}>schedule</i> {t("bonus.expires")} {formatDate(props.o.expires)}
          </div>
          <div className={"bonus-details"}>
            <button
              type="button"
              onClick={openTerms}
              className={"popup-link"}
              data-testid="bonus-offer-terms-link"
            >
              <i className="material-icons">info</i>
              <span>{t("bonus.terms.terms-link")}</span>
            </button>
            {o.bonusConfig?.turnoverContributions?.contributions
              ?.map((c) => getIconFromProduct(c.product))
              .map((c) => {
                return (
                  <i
                    key={c.className}
                    className={c.className}
                  >
                    {c.text}
                  </i>
                );
              })}
          </div>
        </div>
        <div className="col-md-4 actions">
          {(props.claimOfferStatus == RequestState.NONE || props.claimOfferStatus == RequestState.OK) && !inProgress && (
            <button
              className={`btn btn-cta small`}
              onClick={() => {
                setSelectedOfferId(o?.id);
                return props.claim(o?.id);
              }}
              data-testid="bonus-offer-claim-btn"
            >
              {t("bonus.claim")}
            </button>
          )}
          {(props.claimOfferStatus == RequestState.IN_PROGRESS || inProgress) && (
            <button
              disabled={selectedOfferId !== props.o.id}
              className={`btn btn-cta small`}
              data-testid="bonus-offer-claim-btn-pending"
            >
              {selectedOfferId === props.o.id ? (
                <ButtonSpinner
                  width="1rem"
                  height="1rem"
                />
              ) : (
                t("bonus.claim")
              )}
            </button>
          )}
          <ConfirmButton
            className={"btn btn-secondary-popup small"}
            onConfirm={() => {
              setInProgress(true);
              return getContainer()
                .getUserBonusService()
                .cancelBonusOffer(o.id)
                .then(() => {
                  // setInProgress(false);
                  if (props.fetchBonusInfo) {
                    props.fetchBonusInfo();
                  }
                });
            }}
            label={t("bonus.cancel-offer.button-label")}
            errorText={t("bonus.cancel-offer.error-text")}
            confirmText={t("bonus.cancel-offer.confirm-text")}
            confirmTitle={t("bonus.cancel-offer.confirm-header")}
            customCancelText={t("bonus.cancel-offer.custom-cancel-label")}
            data-testid="bonus-offer-cancel-btn"
          />
        </div>
      </div>
    </AccountCard>
  );
};

const rewardTypeLabels: Record<DepositRewardType, string> = {
  [DepositRewardType.FREESPINS]: t("bonus.rewardType.freespins"),
  [DepositRewardType.FREEBET]: t("bonus.rewardType.freebet"),
  [DepositRewardType.CASH]: t("bonus.rewardType.cash"),
};

interface DepositRewardOfferCardProps {
  o: BonusOffer;
  claimOfferStatus?: RequestState;
  claim: (id?: number) => Promise<UserBonusView>;
  fetchBonusInfo: typeof fetchBonusInfo;
}

const DepositRewardOfferCard = (props: DepositRewardOfferCardProps) => {
  const o = props.o;
  const [selectedOfferId, setSelectedOfferId] = useState<undefined | number>(undefined);
  const [inProgress, setInProgress] = useState(false);
  const dispatch = useAppDispatch();
  const openTerms = () =>
    dispatch(setDisplayTermsForBonusConfigId(o.depositRewardConfigId != null ? o.depositRewardConfigId + DEPOSIT_REWARD_ID_OFFSET : undefined));

  const label = o.depositRewardConfigName ?? (o.depositRewardType ? rewardTypeLabels[o.depositRewardType] : t("bonus.offers"));

  return (
    <AccountCard>
      <div className={"row"}>
        {o.depositRewardConfigImageUrl && o.depositRewardConfigImageUrl.trim().length > 0 && (
          <div className={"col-md-2 image"}>
            <div
              className={"bonus-image"}
              style={{ backgroundImage: `url('${o.depositRewardConfigImageUrl}')` }}
            ></div>
          </div>
        )}
        <div className={"col-md-6 content"}>
          <h4>
            {label}
            {o.depositRewardType === DepositRewardType.FREESPINS && o.gameName && ` ${t("bonus.freespinsGame", { game: o.gameName })}`}
          </h4>
          {o.depositRewardDescription && <div className={"text"}>{o.depositRewardDescription}</div>}
          {o.depositRewardType === DepositRewardType.FREESPINS && o.freeSpinsCount ? (
            <div className={"text"}>{t("bonus.freespinsOfferSummary", { count: o.freeSpinsCount, bet: o.perSpinBet, currency: o.currency })}</div>
          ) : (
            <div className={"text"}>
              {o.amount} {o.currency}
            </div>
          )}
          <div className={"expires"}>
            <i className={"material-icons"}>schedule</i> {t("bonus.expires")} {formatDate(o.expires)}
          </div>
          <div className={"bonus-details"}>
            <button
              type="button"
              onClick={openTerms}
              className={"popup-link"}
              data-testid="offer-deposit-reward-terms-link"
            >
              <i className="material-icons">info</i>
              <span>{t("bonus.terms.reward-terms-link")}</span>
            </button>
          </div>
        </div>
        <div className="col-md-4 actions">
          {(props.claimOfferStatus == RequestState.NONE || props.claimOfferStatus == RequestState.OK) && !inProgress && (
            <button
              className={`btn btn-cta small`}
              onClick={() => {
                setSelectedOfferId(o?.id);
                return props.claim(o?.id);
              }}
              data-testid="deposit-reward-claim-btn"
            >
              {t("bonus.claim")}
            </button>
          )}
          {(props.claimOfferStatus == RequestState.IN_PROGRESS || inProgress) && (
            <button
              disabled={selectedOfferId !== o.id}
              className={`btn btn-cta small`}
              data-testid="deposit-reward-claim-btn-pending"
            >
              {selectedOfferId === o.id ? (
                <ButtonSpinner
                  width="1rem"
                  height="1rem"
                />
              ) : (
                t("bonus.claim")
              )}
            </button>
          )}
          <ConfirmButton
            className={"btn btn-secondary-popup small"}
            onConfirm={() => {
              setInProgress(true);
              return getContainer()
                .getUserBonusService()
                .cancelBonusOffer(o.id)
                .then(() => {
                  if (props.fetchBonusInfo) {
                    props.fetchBonusInfo();
                  }
                });
            }}
            label={t("bonus.cancel-offer.button-label")}
            errorText={t("bonus.cancel-offer.error-text")}
            confirmText={t("bonus.cancel-offer.confirm-text")}
            confirmTitle={t("bonus.cancel-offer.confirm-header")}
            customCancelText={t("bonus.cancel-offer.custom-cancel-label")}
            data-testid="deposit-reward-cancel-btn"
          />
        </div>
      </div>
    </AccountCard>
  );
};

const mapStateToProps = (app: AppState, props: BonusOfferProps) => {
  if (!app.settings.settings || !app.settings.settings.currencies || !props.o) {
    return {};
  }
  if (!props.o.bonusConfig || !props.o.bonusConfig.monetaryConfig) {
    return {};
  }
  const currency = props.o.bonusConfig.monetaryConfig.currencyCode;
  return {
    currency: app.settings.settings.currencies.find((c) => c.code == currency),
  };
};
export const BonusOfferComponent = connect(mapStateToProps)(BonusOfferImpl);
