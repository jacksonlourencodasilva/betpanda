import React, { Component } from "react";
import "./styles/PokerView.scss";
import { connect } from "react-redux";
import { Redirect } from "react-router";
import { Dispatch } from "redux";
import { fetchAndParseContent, fetchContent } from "../contenful/ContentfulActions";
import { ContentModelName, PokerPagePayload, PopupManager } from "../contenful/types";
import { AccountBalance, CurrencyDefinition, Settings } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { toggleShowPoker } from "../navigation/NavigationActions";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import { History, Location } from "history";
import BundleBonusContainer from "../storepage/BundleBonusContainer";
import { isEmpty } from "../user/ui/utils";
import MetaHelmet from "../utils/MetaHelmet";
import { formatUrl } from "../utils/UrlUtils";
import PokerComponent from "./PokerComponent";
import { recordPokerLaunchQueryOnLandingRoute } from "./pokerLaunchQuery";

type AllProps = PropsFromState & PropsFromDispatch & OtherProps;

export class PokerView extends Component<AllProps> {
  componentDidMount(): void {
    recordPokerLaunchQueryOnLandingRoute(this.props.location.pathname, this.props.location.search);
    this.props.loggedIn && localStorage.setItem("lastProductUsed", "poker");

    if (this.props.pokerPage == undefined) {
      this.props.fetchAndParse(ContentModelName.POKERPAGE, this.props.lng);
    }

    if (this.props.settings == undefined) {
      this.props.fetchSettings();
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    // Deliberately does NOT re-record the launch query on a location change. The
    // modal machinery rewrites this route's query string in place while it stays
    // mounted, so reacting to that would overwrite the captured deep-link with
    // whatever the address bar happened to hold after a login modal opened.
    if (this.props.lng) {
      if (this.props.lng !== prevProps.lng) {
        this.props.fetchContent(ContentModelName.POKERPAGE, this.props.lng);
        this.props.fetchContent(ContentModelName.GLOBAL, this.props.lng);
      }
    }
  }

  componentWillUnmount() {
    this.props.toggleShowPoker && this.props.toggleShowPoker(false);
  }

  renderPokerBanner() {
    if (this.props.pokerPage !== undefined) {
      if (this.props.pokerPage.banner && this.props.pokerPage.banner.fields !== undefined) {
        return this.props.pokerPage.banner.fields.file.url;
      }
    } else {
      return "";
    }
  }

  handleClickPlayPoker = () => {
    this.props.history.push("/poker/play");
  };

  handleClickDeposit = () => {
    this.props.showCashier?.();
  };

  render() {
    const title: string = (this.props.settings && this.props.settings.title) || "";
    const subtitle: string = t("meta.poker.title") || "";
    const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
    const description: string = t("meta.poker.description") || "";
    const keywords: string = t("meta.poker.keywords") || "";
    let seoTitle = "";
    let seoDescription = "";
    let seoImageURL = "";
    const locale = getContainer().getSettingsService().getActiveLocale().code;
    if (this.props.pokerPage && this.props.pokerPage.seo) {
      seoTitle = this.props.pokerPage.seo.title || "";
      seoDescription = this.props.pokerPage.seo.description || "";
      seoImageURL = formatUrl(this.props.pokerPage.seo.image?.fields.file.url) || "";
    }
    if (this.props.settings?.startPokerOnOpen && this.props.loggedIn) {
      return <Redirect to={"/poker/play"} />;
    }

    return (
      <div className="pokerView">
        <MetaHelmet
          title={!isEmpty(seoTitle) ? seoTitle : fullTitle}
          description={!isEmpty(seoDescription) ? seoDescription : description}
          keywords={keywords}
          ogTitle={seoTitle}
          ogDescription={seoDescription}
          ogImage={seoImageURL}
          lang={locale}
        />
        {this.props.pokerPage && (
          <React.Fragment>
            <BundleBonusContainer />
            <PokerComponent
              onClickPlayPoker={this.handleClickPlayPoker}
              onClickDeposit={this.handleClickDeposit}
              settings={this.props.settings}
              loggedIn={this.props.loggedIn}
              pokerPage={this.props.pokerPage}
              depositButtonTitle={t("global.depositButton")}
              buttonTitle={t("global.playPoker")}
              imgSrc={this.renderPokerBanner()}
            />
          </React.Fragment>
        )}
      </div>
    );
  }
}

interface OtherProps {
  history: History;
  location: Location;
}

interface PropsFromState {
  pokerPage?: PokerPagePayload;
  balances?: AccountBalance[];
  currencies?: Array<CurrencyDefinition>;
  loggedIn: boolean;
  settings?: Settings;
  activeCurrency?: string;
  lng: string;
  popupManager?: PopupManager;
  pokerVisible: boolean;
}

interface PropsFromDispatch {
  fetchContent: typeof fetchContent;
  fetchAndParse: typeof fetchAndParseContent;
  fetchSettings: typeof fetchSettings;
  toggleShowPoker?: typeof toggleShowPoker;
  showCashier: () => void;
}

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    fetchContent: (contentModelName: ContentModelName) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchContent(contentModelName, getContainer().getSettingsService().getActiveLocale().code) as any),
    fetchAndParse: (contentModelName: ContentModelName) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(contentModelName, getContainer().getSettingsService().getActiveLocale().code) as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchSettings: () => dispatch(fetchSettings() as any),
    showCashier: () => dispatch(showCashier(true)),
    toggleShowPoker: (show: boolean) => dispatch(toggleShowPoker(show)),
  };
};

const mapStateToProps = (app: AppState) => {
  return {
    pokerPage: app.contentful.pokerPage,
    balances: app.user.balances,
    currencies: app.user.user != undefined ? app.user.user.currencies : undefined,
    loggedIn: LoginStatus.LOGGED_IN == app.user.status,
    settings: app.settings.settings ? app.settings.settings : {},
    global: app.contentful.global,
    activeCurrency: app.user.activeCurrency,
    lng: getContainer().getSettingsService().getActiveLocale().code,
    popupManager: app.contentful.popupManager,
    pokerVisible: app.navigation.pokerVisible,
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(PokerView);
