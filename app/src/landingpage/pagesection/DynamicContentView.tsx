import { useEffect, useState } from "react";

import { useDispatch } from "react-redux";
import {
  BadgeList,
  BannerCarousel,
  BaseContent,
  BetbyBanner,
  GameListSection,
  GameSpotlight,
  GamesSliderProps,
  HeroBannerTwoColumns,
  InfoPageAccordion,
  PageSection,
  PanelSection,
  SectionBoxes,
  StrapiWidget,
  StyledTextList,
} from "../../contenful/types";
import Badges from "../../promopage/Badges";
import { WindowSize } from "../../settings/SettingsReducer";
import { InfoPageAccordionComponent } from "../../ui/InfoPageAccordionComponent";
import { BannerCarouselComponent } from "../BannerCarouselComponent";
import { BetByBannerWrapper } from "./BetbyBannerSectionComponent";
import { CarouselPanelComponent } from "./CarouselPanelComponent";
import GameListSectionComponent, { CategoryGameListSectionComponent } from "./GameListSectionComponent";
import GameSpotlightComponent from "./GameSpotlightComponent";
import { GamesSlider } from "./GamesSlider";
import { HeroBannerTwoColumnsComponent } from "./HeroBannerTwoColumnsComponent";
import PageSectionComponent from "./PageSectionComponent";
import PanelSectionComponent from "./PanelSectionComponent";
import SectionBoxesComponent from "./SectionBoxesComponent";
import { StyledTextListComponent } from "./StyledTextListComponent";
import { WidgetLoader } from "../../core/ui/organisms/Widget/WidgetLoader";

export enum DynamicContentEnum {
  PAGESECTION = "pageSection",
  SECTIONBOXES = "sectionBoxes",
  INFOPAGEACCORDION = "infoPageAccordion",
  GAMELISTSECTION = "gameListSection",
  GAMESPOTLIGHT = "gameSpotlight",
  HERO_BANNER_TWO_COLUMNS = "heroBannerTwoColumns",
  STYLED_TEXT_LIST = "styledTextList",
  BADGELIST = "badgeList",
  PANEL_SECTION = "panelSection",
  BANNER_CAROUSEL = "bannerCarousel",
  BETBY_BANNER = "betbyBanner",
  GAMESLIDER = "gameSlider",
  WIDGET = "widget",
}

export const STRAPI_DYNAMIC_CONTENT_MAP = [
  { dynamic: DynamicContentEnum.BANNER_CAROUSEL, strapi: "general.banner-carousel" },
  { dynamic: DynamicContentEnum.SECTIONBOXES, strapi: "general.section-boxes" },
  { dynamic: DynamicContentEnum.GAMELISTSECTION, strapi: "casino.game-list-section" },
  { dynamic: DynamicContentEnum.GAMESPOTLIGHT, strapi: "casino.game-spotlight" },
  { dynamic: DynamicContentEnum.PAGESECTION, strapi: "general.page-section" },
  { dynamic: DynamicContentEnum.PANEL_SECTION, strapi: "general.panel-section" },
  { dynamic: DynamicContentEnum.BADGELIST, strapi: "general.badge-list" },
  { dynamic: DynamicContentEnum.STYLED_TEXT_LIST, strapi: "general.styled-text-list" },
  { dynamic: DynamicContentEnum.INFOPAGEACCORDION, strapi: "general.info-page-accordion" },
  { dynamic: DynamicContentEnum.HERO_BANNER_TWO_COLUMNS, strapi: "general.hero-banner-two-columns" },
  { dynamic: DynamicContentEnum.BETBY_BANNER, strapi: "general.betby-banner" },
  { dynamic: DynamicContentEnum.GAMESLIDER, strapi: "casino.game-slider" },
  { dynamic: DynamicContentEnum.WIDGET, strapi: "general.widget-component" },
];

interface DynamicContentViewProps {
  dynamicContent?: BaseContent[];
  infoPageId?: string;
  loggedIn?: boolean;
  isFooter?: boolean;
  country?: string;
  activeCurrency?: string;
}
export function DynamicContentView({ dynamicContent, infoPageId, loggedIn, isFooter }: DynamicContentViewProps) {
  const dispatch = useDispatch();
  const [mobile, setMobile] = useState(window.innerWidth <= WindowSize.WIDTH_LG);
  const [heightAccordion, setHeightAccordion] = useState(0);
  const [expandedAccordionIndex, setExpandedAccordionIndex] = useState<number | null>(null);

  const resize = () => {
    if (window.innerWidth <= WindowSize.WIDTH_LG) {
      setMobile(true);
    } else {
      setMobile(false);
    }

    const cardBodyClass = document.querySelectorAll<HTMLElement>(".expandable-accordion.expanded");
    for (let i = 0; i < cardBodyClass.length; i++) {
      const heightExpanded = cardBodyClass[i].scrollHeight;
      setHeightAccordion(heightExpanded);

      if (cardBodyClass[i].style.height != `auto`) {
        cardBodyClass[i].style.height = `auto`;
        cardBodyClass[i].style.maxHeight = `${heightExpanded}px`;
      } else {
        const heightExpanded = cardBodyClass[i].scrollHeight;
        cardBodyClass[i].style.height = `${heightAccordion}px`;
        cardBodyClass[i].style.maxHeight = `${heightExpanded}px`;
      }
    }
  };
  useEffect(() => {
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  if (dynamicContent !== undefined && dynamicContent.length > 0) {
    const result = dynamicContent.map((section, index) => {
      if (section === undefined) {
        return null;
      }
      let contentType = section._contentType;
      if (!contentType) {
        // not in contentful, check strapi
        contentType = STRAPI_DYNAMIC_CONTENT_MAP.find((c) => c.strapi === section.__component)?.dynamic;
      }
      if (!contentType) {
        return null;
      }

      switch (contentType) {
        case DynamicContentEnum.GAMESLIDER:
          return (
            <GamesSlider
              key={index}
              mobile={mobile}
              section={section as GamesSliderProps}
            />
          );
        case DynamicContentEnum.PANEL_SECTION:
          if ((section as PageSection).type === "carousel") {
            return (
              <CarouselPanelComponent
                key={index}
                section={section as PanelSection}
              />
            );
          } else {
            return (
              <PanelSectionComponent
                key={index}
                mobile={mobile}
                section={section as PanelSection}
                loggedIn={loggedIn}
              />
            );
          }
        case DynamicContentEnum.BETBY_BANNER:
          return (
            <BetByBannerWrapper
              key={index}
              section={section as BetbyBanner}
            />
          );
        case DynamicContentEnum.BADGELIST:
          return (
            <Badges
              key={index}
              mobile={mobile}
              section={section as BadgeList}
            />
          );
        case DynamicContentEnum.HERO_BANNER_TWO_COLUMNS:
          return (
            <HeroBannerTwoColumnsComponent
              key={index}
              mobile={mobile}
              section={section as HeroBannerTwoColumns}
              loggedIn={loggedIn}
              isFooter={isFooter}
            />
          );
        case DynamicContentEnum.STYLED_TEXT_LIST:
          return (
            <StyledTextListComponent
              key={index}
              mobile={mobile}
              section={section as StyledTextList}
              loggedIn={loggedIn}
            />
          );
        case DynamicContentEnum.PAGESECTION:
          return (
            <PageSectionComponent
              key={index}
              mobile={mobile}
              section={section as PageSection}
            />
          );
        case DynamicContentEnum.SECTIONBOXES:
          return (
            <SectionBoxesComponent
              key={index}
              mobile={mobile}
              section={section as SectionBoxes}
            />
          );
        case DynamicContentEnum.INFOPAGEACCORDION:
          return (
            <InfoPageAccordionComponent
              key={index}
              mobile={mobile}
              section={section as InfoPageAccordion}
              infoPageId={infoPageId}
              index={index.toString()}
              isExpanded={expandedAccordionIndex === index}
              onToggle={() => setExpandedAccordionIndex(expandedAccordionIndex === index ? null : index)}
            />
          );
        case DynamicContentEnum.GAMELISTSECTION: {
          const sec = section as GameListSection;
          const promoLength = (sec.listOfGamePromo ?? []).length;
          if (promoLength > 0 || !sec.categoryId) {
            return (
              <GameListSectionComponent
                key={index}
                mobile={mobile}
                section={sec}
              />
            );
          } else {
            return (
              <CategoryGameListSectionComponent
                key={index}
                mobile={mobile}
                section={sec}
              />
            );
          }
        }
        case DynamicContentEnum.GAMESPOTLIGHT:
          return (
            <GameSpotlightComponent
              key={index}
              mobile={mobile}
              section={section as GameSpotlight}
            />
          );
        case DynamicContentEnum.BANNER_CAROUSEL:
          return (
            <BannerCarouselComponent
              key={index}
              section={section as BannerCarousel}
            />
          );
        case DynamicContentEnum.WIDGET: {
          const { widget, customAttributes } = section as StrapiWidget;
          return (
            <WidgetLoader
              key={index}
              webComponentName={widget?.webComponentName}
              scriptUrl={widget?.scriptUrl}
              customAttributes={customAttributes}
            />
          );
        }
        default:
          return null;
      }
    });
    return <>{result}</>;
  } else {
    return <></>;
  }
}
