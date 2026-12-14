import { connect } from "react-redux";
import { BonusConfig, BonusUpcomingOffer, ContributionProduct, DepositRewardConfig, DepositRewardType } from "../http/protocol";
import { showCashier } from "../payments/DepositActions";

import Translator from "../Translator";
import "./BonusPage.scss";
import { t } from "../i18n";
import { RouteComponentProps, withRouter } from "react-router";
import UFO from "../assets/cow_ufo.png";

import { AccountCard } from "../ui/AccountUI";
import { BrandA } from "../ui/buttons/buttons";

import { setActiveCurrency } from "../user/UserActions";
import { setDisplayTermsForBonusConfigId } from "./BonusActions";
import { useAppDispatch } from "../RootReducer";

export const DEPOSIT_REWARD_ID_OFFSET = 1000000;

const mapDepositRewardToBonusConfig = (config: DepositRewardConfig): BonusConfig => ({
  id: config.id ? config.id + DEPOSIT_REWARD_ID_OFFSET : undefined,
  name: config.name,
  summary: config.description,
  imageUrl: config.imageUrl,
  translations: [],
});

export const NextBonuses = (props: {
  bonuses: BonusUpcomingOffer[];
  depositRewards?: DepositRewardConfig[];
  activeCurrency: string;
  dbt: string;
  setActiveCurrency(cc: string): typeof setActiveCurrency;
  firstNextCurrency: string;
}) => {
  const next = !!props.bonuses.find((bonus: BonusUpcomingOffer) => bonus.bonusConfig?.monetaryConfig?.currencyCode === props.activeCurrency);
  const hasDepositRewards = !!(props.depositRewards || []).find((r) => r.currencyCode === props.activeCurrency);

  let bonuses: React.ReactNode[] = [];
  bonuses = props.bonuses
    .filter((b: BonusUpcomingOffer) => b.bonusConfig?.monetaryConfig?.currencyCode == props.activeCurrency)
    .filter((b: BonusUpcomingOffer) => b.bonusConfig) // Filter out undefined bonusConfig
    .map((b: BonusUpcomingOffer) => (
      <NextBonus
        key={(b.bonusConfig as BonusConfig).id}
        bonus={b.bonusConfig as BonusConfig}
        dbt={props.dbt}
      />
    ));

  const rewardBonuses = (props.depositRewards || [])
    .filter((r) => r.currencyCode === props.activeCurrency)
    .map((r) => (
      <NextBonus
        key={"reward-" + r.id}
        bonus={mapDepositRewardToBonusConfig(r)}
        dbt={props.dbt}
        isDepositReward={true}
        gameName={r.rewardType === DepositRewardType.FREESPINS ? r.gameName : undefined}
      />
    ));
  bonuses = bonuses.concat(rewardBonuses);
  return (
    <>
      {(next || hasDepositRewards) && (
        <>
          <h3 className={"section"}>{t("bonus.next")}</h3>
          {bonuses}
        </>
      )}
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
            {props.firstNextCurrency.length > 0 && (
              <>
                <br />
                <p>{t("bonus.bonusOfferOther", { currencyCode: props.firstNextCurrency })}</p>
                <button
                  onClick={() => {
                    if (typeof props.setActiveCurrency === "function") {
                      props.setActiveCurrency(props.firstNextCurrency);
                    }
                  }}
                  className="btn btn-primary"
                  data-testid="next-bonus-switch-currency-btn"
                >
                  {t("bonus.switch-button", { currencyCode: props.firstNextCurrency })}
                </button>
              </>
            )}
            {props.firstNextCurrency.length === 0 && <p className={"notFound-text"}>{t("bonus.bonusOffersEmpty")}</p>}
          </div>
        )}
      </div>
    </>
  );
};

interface NextBonusProps {
  bonus?: BonusConfig;
  dbt?: string;
  isDepositReward?: boolean;
  gameName?: string;
}
interface Props extends RouteComponentProps {
  openCashier?: () => void;
}
type AllProps = NextBonusProps & Props;

const NextBonusImpl = (props: AllProps) => {
  const dispatch = useAppDispatch();
  const openTerms = () => dispatch(setDisplayTermsForBonusConfigId(props.bonus?.id));
  if (!props.bonus) {
    return <div />;
  }
  const b = props.bonus;
  const contributions = b.turnoverContributions && b.turnoverContributions.contributions;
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
            {b.translations && b.translations.length > 0 ? (
              <Translator
                defaultTranslation={b.name}
                translations={b.translations.map((t) => ({ lng: t.language, value: t.name }))}
              />
            ) : (
              b.name
            )}
            {props.isDepositReward && props.gameName && ` ${t("bonus.freespinsGame", { game: props.gameName })}`}
          </h4>
          <div className={"text"}>
            {b.translations && b.translations.length > 0 ? (
              <Translator
                defaultTranslation={b.summary}
                translations={b.translations.map((t) => ({ lng: t.language, value: t.summary }))}
              />
            ) : (
              b.summary
            )}
          </div>
          <div className={"bonus-details"}>
            <button
              type="button"
              onClick={openTerms}
              className={"popup-link"}
              data-testid={props.isDepositReward ? "next-deposit-reward-terms-link" : "bonus-terms-link"}
            >
              <i className="material-icons">info</i>
              <span>{props.isDepositReward ? t("bonus.terms.reward-terms-link") : t("bonus.terms.terms-link")}</span>
            </button>
            {contributions?.map((c) => {
              const ic = getIconFromProduct(c.product);
              return (
                <i
                  key={c.id}
                  className={ic.className}
                >
                  {ic.text}
                </i>
              );
            })}
          </div>
        </div>
        <div className={"col-md-4 actions"}>
          <BrandA
            onClick={() => props.openCashier?.()}
            className="btn btn-cta small"
            data-testid="next-bonus-deposit-btn"
          >
            {props.dbt}
          </BrandA>
        </div>
      </div>
    </AccountCard>
  );
};
interface BonusIcon {
  text?: string;
  className?: string;
}

export const getIconFromProduct = (product?: ContributionProduct): BonusIcon => {
  let icon = "";
  let text = undefined;
  switch (product) {
    case ContributionProduct.CASINO:
      icon = "custom-icons-cherry";
      break;
    case ContributionProduct.SPORTSBOOK:
      icon = "material-icons";
      text = "sports_baseball";
      break;
    case ContributionProduct.POKER:
      icon = "custom-icons-spade";
      break;
    case ContributionProduct.RACING:
      icon = "custom-icons-horse";
      break;
    default:
      icon = "";
      break;
  }
  return { className: icon, text: text };
};
export const NextBonus = connect(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (state: any, props: NextBonusProps) => props,
  (dispatch) => ({ openCashier: () => dispatch(showCashier(true)) }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
)(withRouter(NextBonusImpl as any) as any);
