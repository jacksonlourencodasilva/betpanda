import React, { useCallback, useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { Link, Route, Switch, useLocation } from "react-router-dom";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentStatus } from "../contenful/ContentfulReducer";
import { BaseContent, ContentModelName, ImageObject, Provider, Providers, SportsPagePayload } from "../contenful/types";
import { BonusSportsbookInfo, Settings, SportsbookProvider } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import Root from "../layout/Root";
import { toggleShowSportsbook } from "../navigation/NavigationActions";
import { AppState, useAppSelector } from "../RootReducer";
import { getStatusForContent } from "../selectors/content-selectors";
import { BrandA } from "../ui/buttons/buttons";
import { isEmpty } from "../user/ui/utils";
import MetaHelmet from "../utils/MetaHelmet";
import { formatUrl } from "../utils/UrlUtils";
import BetbySportsComponent from "./providers/BetbySportsComponent";
import SabaSportsComponent from "./providers/SabaSportsComponent";
import Song88SportsComponent from "./providers/Song88SportsComponent";
import UltraplaySportsComponent from "./providers/UltraplaySportsComponent";

interface RenderProvider {
  provider?: SportsbookProvider | Providers;
  pathname?: string;
  hasContent?: boolean;
}

const SPORTSBOOK_CAROUSEL_COMPONENT = "general.banner-carousel";

// The multi-provider hub splits its dynamic content in two: the carousel feeds the
// header above the provider grid, everything else renders below it. The two selectors
// are exact complements so no block is dropped or rendered twice.
export function getSportsbookCarouselContent(dynamicContent?: BaseContent[]): BaseContent[] | undefined {
  return dynamicContent?.filter((c) => c.__component === SPORTSBOOK_CAROUSEL_COMPONENT);
}

export function getSportsbookBodyContent(dynamicContent?: BaseContent[]): BaseContent[] | undefined {
  return dynamicContent?.filter((c) => c.__component !== SPORTSBOOK_CAROUSEL_COMPONENT);
}
export default function Sportsbook() {
  const settings = useAppSelector((app: AppState) => app.settings.settings);
  const sportPageContent = useAppSelector((app: AppState) => app.contentful.sportsPage);
  const currency = useAppSelector((app: AppState) => app.user.activeCurrency);
  const userLoaded = useAppSelector((app: AppState) => app.user.userInfoLoaded);
  const [showBonusModal, setShowBonusModal] = useState<boolean>(false);
  const [bonusInfo, setBonusInfo] = useState<BonusSportsbookInfo | undefined>(undefined);

  const [provider, setProvider] = useState<SportsbookProvider | undefined>(undefined);
  const [isMultipleProviders, setIsMultipleProviders] = useState<boolean>(false);
  const dispatch = useDispatch();
  const loggedIn = useAppSelector((app: AppState) => app.user.user?.loggedIn);
  const location = useLocation();
  const [freshChatLoaded, setfreshChatLoaded] = useState<boolean>(false);

  const contentStatus = useAppSelector((s) => getStatusForContent(s, ContentModelName.SPORTSPAGE));

  useEffect(() => {
    if (settings && settings.sportsbookConfig && settings.sportsbookConfig.enabledConfig) {
      setIsMultipleProviders(true);
    } else {
      setIsMultipleProviders(false);
      setProvider(settings?.sportsbookProvider);
    }
  }, [location.pathname, settings]);

  useEffect(() => {
    if (!sportPageContent) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchAndParseContent(ContentModelName.SPORTSPAGE, getContainer().getSettingsService().getActiveLocale().code) as any);
    }
  }, [dispatch, sportPageContent]);

  const getSportsBonus = useCallback(async () => {
    if (!currency) {
      return;
    }
    try {
      const bonus = await getContainer().getUserBonusService().getSportsbookBonusInfo(currency);
      const showBonusInfo = bonus.activeBonus;
      setBonusInfo(bonus);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setShowBonusModal(showBonusInfo as any);
    } catch (error) {
      error;
    }
  }, [currency]);

  useEffect(() => {
    if (bonusInfo === undefined && loggedIn && currency) {
      getSportsBonus();
    }
  }, [bonusInfo, getSportsBonus, loggedIn, currency]);

  useEffect(() => {
    const fcWidget = window.fcWidget;
    if (fcWidget && fcWidget.isLoaded() && !freshChatLoaded) {
      if (fcWidget) {
        if (provider === SportsbookProvider.ULTRAPLAY) {
          fcWidget.setConfig({ headerProperty: { direction: "ltr" } });
        }
      }
      setfreshChatLoaded(true);
    }

    return () => {
      if (fcWidget) {
        fcWidget.setConfig({ headerProperty: { direction: "rtl" } });
      }
      setfreshChatLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function createProviderRender() {
    const providerList = settings?.sportsbookConfig?.providers;
    const contentProviderList = sportPageContent?.providers && sportPageContent?.providers.provider ? sportPageContent?.providers.provider : [];

    return providerList?.map((p) => {
      const provider: RenderProvider = { hasContent: false, provider: p.provider, pathname: p.pathname };

      const matchedContent = contentProviderList?.find((c) => c.name === p.provider);
      if (matchedContent) {
        provider.hasContent = true;
        provider.provider = matchedContent;
      }

      return provider;
    });
  }

  function renderBonusInfoModal(): React.ReactNode {
    const title = t("bonus.sportsbook-info-title");

    let body;

    if (bonusInfo?.activeSportsbookBonus) {
      body = t("bonus.sportsbook-info-sportsbook-bonus-body");
    } else {
      body = t("bonus.sportsbook-info-other-bonus-body");
    }

    return (
      <Modal
        show={showBonusModal}
        onHide={() => setShowBonusModal(false)}
      >
        <Modal.Header closeButton={true}>
          <h4>{title}</h4>
        </Modal.Header>
        <Modal.Body>
          <div className={"alert alert-warning"}>{body}</div>
        </Modal.Body>
        <Modal.Footer>
          <BrandA
            className={"btn btn-primary small"}
            onClick={() => setShowBonusModal(false)}
          >
            {t("rewards.claim-dialog.close")}
          </BrandA>
        </Modal.Footer>
      </Modal>
    );
  }

  if (contentStatus !== ContentStatus.SUCCESS) {
    // Reserve a viewport of in-flow height while content loads so the sibling footer
    // (added by MenuLayoutRoutes) is not painted high and then shoved down when the
    // tall sportsbook content arrives.
    return <div className="content-height-reserve" />;
  }

  if (isMultipleProviders) {
    const { seoTitle, title, seoDescription, description, keywords, seoImageURL, locale } = getSEOData(settings, sportPageContent);
    const carouselContent = getSportsbookCarouselContent(sportPageContent?.dynamicContent);
    const bodyContent = getSportsbookBodyContent(sportPageContent?.dynamicContent);
    return (
      <Root>
        {bonusInfo && renderBonusInfoModal()}
        <Switch>
          <Route path="/sportsbook">
            <MetaHelmet
              title={!isEmpty(seoTitle) ? seoTitle : title}
              description={!isEmpty(seoDescription) ? seoDescription : description}
              keywords={keywords}
              ogTitle={seoTitle}
              ogDescription={seoDescription}
              ogImage={seoImageURL}
              lang={locale}
            />
          </Route>
        </Switch>
        <div className="container provider-container">
          {carouselContent?.length ? (
            <div className="content-wrapper">
              <DynamicContentView
                dynamicContent={carouselContent}
                loggedIn={loggedIn}
              />
            </div>
          ) : null}
          <div className="provider-card-wrapper">
            {createProviderRender()?.map((p, i) => {
              if (p.hasContent) {
                return (
                  <SportsBooksProviderWithContent
                    key={i}
                    provider={p.provider as Provider}
                    pathname={p.pathname}
                  />
                );
              } else {
                return (
                  <SportsBooksProviderWithNoContent
                    key={i}
                    provider={p.provider as SportsbookProvider}
                    pathname={p.pathname}
                  />
                );
              }
            })}
          </div>
          {bodyContent?.length ? (
            <div className="content-wrapper">
              <DynamicContentView
                dynamicContent={bodyContent}
                loggedIn={loggedIn}
              />
            </div>
          ) : null}
        </div>
      </Root>
    );
  } else {
    const { seoTitle, title, seoDescription, description, keywords, seoImageURL, locale } = getSEOData(settings, sportPageContent);
    return (
      <Root>
        {bonusInfo && renderBonusInfoModal()}
        <Switch>
          <Route path="/sportsbook">
            <MetaHelmet
              title={!isEmpty(seoTitle) ? seoTitle : title}
              description={!isEmpty(seoDescription) ? seoDescription : description}
              keywords={keywords}
              ogTitle={seoTitle}
              ogDescription={seoDescription}
              ogImage={seoImageURL}
              lang={locale}
            />
          </Route>
        </Switch>
        {renderSportsComponent(provider, location, userLoaded)}
        {sportPageContent && (
          <DynamicContentView
            dynamicContent={sportPageContent.dynamicContent}
            loggedIn={loggedIn}
          />
        )}
      </Root>
    );
  }
}

export const renderSportsComponent = (provider: SportsbookProvider | undefined, location: ReturnType<typeof useLocation>, userLoaded?: boolean) => {
  switch (provider) {
    case SportsbookProvider.SONG88:
      return <Song88SportsComponent lng={"en"} />;
    case SportsbookProvider.ULTRAPLAY:
      return <UltraplaySportsComponent lng={"en"} />;
    case SportsbookProvider.SABA:
      return <SabaSportsComponent lng={"en"} />;
    case SportsbookProvider.BETBY:
      if (userLoaded && location.pathname.includes("/sportsbook")) {
        return <BetbySportsComponent />;
      } else {
        return null;
      }

    default:
      return null;
  }
};

const SportsBooksProviderWithNoContent = (props: { provider: SportsbookProvider; pathname?: string }) => {
  const dispatch = useDispatch();

  return (
    <div className="provider-card no-content">
      <div className="">
        <section className="text-section">
          <h2>{props.provider}</h2>
        </section>
        <section className="cta-section">
          <Link
            onClick={() => dispatch(toggleShowSportsbook(true))}
            to={`/sportsbook/${props.pathname}`}
            className="btn btn-primary"
          >
            {t("sportsbook.choose-provider")}
          </Link>
        </section>
      </div>
    </div>
  );
};

const SportsBooksProviderWithContent = (props: { provider?: Provider; pathname?: string }) => {
  const dispatch = useDispatch();
  const toImage = (img?: ImageObject) => {
    return {
      url: img?.fields?.file?.url,
      width: img?.fields?.file?.details?.image?.width,
      height: img?.fields?.file?.details?.image?.height,
    };
  };

  return (
    <div
      style={{ background: `url(${toImage(props.provider?.image).url}) no-repeat`, backgroundSize: "cover" }}
      className="provider-card content"
    >
      <div className="">
        <section className="text-section">{props.provider && props.provider.description && <p>{props.provider.description}</p>}</section>
        <section className="cta-section">
          <Link
            onClick={() => dispatch(toggleShowSportsbook(true))}
            to={`/sportsbook/${props.pathname}`}
            className="btn btn-primary"
          >
            {t("sportsbook.choose-provider")}
          </Link>
        </section>
      </div>
    </div>
  );
};

interface SEOData {
  title: string;
  description: string;
  keywords: string;
  seoTitle: string;
  seoDescription: string;
  seoImageURL: string;
  locale: string;
}

export function getSEOData(settings?: Settings, sportPageContent?: SportsPagePayload): SEOData {
  const title = (settings && settings.title) || "";
  const subtitle = t("meta.sportsbook.title") || "";
  const fullTitle = `${title}${subtitle.length > 0 ? " - " + subtitle : ""}`;
  const description = t("meta.sportsbook.description") || "";
  const keywords = t("meta.sportsbook.keywords") || "";

  let seoTitle = "";
  let seoDescription = "";
  let seoImageURL = "";
  const locale = getContainer().getSettingsService().getActiveLocale().code;

  if (sportPageContent && sportPageContent.seo) {
    seoTitle = sportPageContent.seo.title || "";
    seoDescription = sportPageContent.seo.description || "";
    seoImageURL = formatUrl(sportPageContent.seo.image?.fields.file.url) || "";
  }

  return {
    title: fullTitle,
    description: !isEmpty(seoDescription) ? seoDescription : description,
    keywords,
    seoTitle: !isEmpty(seoTitle) ? seoTitle : fullTitle,
    seoDescription: !isEmpty(seoDescription) ? seoDescription : description,
    seoImageURL,
    locale,
  };
}
