import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CasinoLobbyCategory, CasinoPageTab, GameTag } from "../../http/protocol";
import "./styles/CasinoCategories.scss";
import { useRouteMatch, withRouter } from "react-router";
import { useHistory } from "react-router-dom";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";
import {
  getDefaultPageId,
  getSearchValue,
  getSelectedCategory,
  getSelectedCategoryId,
  getSelectedPage,
  getSelectedTabId,
  getStudios,
  getTabsByPageId,
  getTags,
  isDefaultPage,
  isSearching,
} from "../../selectors/casino-selectors";
import Translator, { Translation, getTranslation, mapToTranslations } from "../../Translator";
import { ellipsisText, goToLobby, toSEOFriendlyString } from "../../user/ui/utils";
import { clearFilters } from "../CasinoActions";
import CasinoBonusFilter from "./CasinoBonusFilter";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { useCasinoFilterParams, useClearAllFilterParams, useIsFilterParamsActive } from "./CasinoFilterParams";

interface ButtonProps {
  category: CasinoPageTab;
  onClick: () => void;
  active: boolean;
}

const CategoryButton = (props: ButtonProps) => {
  if (!props.category || !props.category.name) {
    return <div />;
  }
  const translations: Translation[] = [];

  if (props.category.translations) {
    Object.keys(props.category.translations).forEach((k) => {
      if (props.category.translations) {
        translations.push({ lng: k, value: props.category.translations[k] });
      }
    });
  }

  return (
    <li className={"nav-item"}>
      <a
        className={"nav-link " + (props.active ? "active" : "")}
        onClick={props.onClick}
      >
        {!props.active ? (
          <span className={"title"}>
            <Translator
              defaultTranslation={props.category.name}
              translations={translations}
            />
          </span>
        ) : (
          <h1 className={"title seo-title"}>
            <Translator
              defaultTranslation={props.category.name}
              translations={translations}
            />
          </h1>
        )}
      </a>
    </li>
  );
};

const getFilterText = (allToFilter: GameTag[], selectedFilterIds: number[]) => {
  if (selectedFilterIds?.length < 1) return;

  const text = allToFilter
    ?.filter((s) => selectedFilterIds.includes(s.id ?? 0))
    .map((s) => s.name)
    .join(", ");
  return ellipsisText(40, text);
};

export const CasinoTabMenu = () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let timeout: any;
  const dispatch = useDispatch();
  const history = useHistory();
  const defaultPage = useSelector((app: AppState) => isDefaultPage(app));
  const selectedPage = useSelector((app: AppState) => getSelectedPage(app));
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  let casinoPageId = useSelector((app: AppState) => getDefaultPageId(app));
  const match = useRouteMatch<{ pageId?: string; tabId?: string }>();
  if (match.params.pageId && "" + parseInt(match.params.pageId) == "" + match.params.pageId) {
    casinoPageId = parseInt(match.params.pageId);
  }

  const tabs: CasinoPageTab[] = useSelector((app: AppState) => getTabsByPageId(app, casinoPageId ?? -1));
  const lng = getContainer().getSettingsService().getActiveLocale().code;
  const searching: boolean = useSelector((app: AppState) => isSearching(app));
  const selectedCategoryId: number | undefined = useSelector((app: AppState) => getSelectedCategoryId(app));
  const selectedCategory: CasinoLobbyCategory | undefined = useSelector((app: AppState) => getSelectedCategory(app));
  const isCategorySelected = typeof selectedCategoryId != "undefined";
  const searchValue = useSelector((app: AppState) => getSearchValue(app));
  const selectedTabId = useSelector((app: AppState) => getSelectedTabId(app));
  const studios = useSelector((app: AppState) => getStudios(app));
  const tags = useSelector((app: AppState) => getTags(app));
  const { selectedProviders, selectedFeatures } = useCasinoFilterParams();
  const clearAllFilterParams = useClearAllFilterParams();
  const isFilterActive = useIsFilterParamsActive();
  const studioText = getFilterText(studios, selectedProviders);
  const tagText = getFilterText(tags, selectedFeatures);

  const [selectedTab, setSelectedTab] = useState(selectedTabId);
  useEffect(() => {
    setSelectedTab(selectedTabId);
  }, [selectedTabId]);

  const handleOnClick = (tab: CasinoPageTab | undefined) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    if (tab?.id) {
      setSelectedTab(tab.id);
      if (tab.id == selectedTab) {
        return;
      }
      //to get a more responsive UI
      timeout = setTimeout(() => {
        if (tab?.id) {
          if (defaultPage) {
            history.push(`/casino/${tab.id}/${toSEOFriendlyString(tab.name)}`);
          } else if (selectedPage) {
            history.push(`/casino/page/${selectedPage.id}/${toSEOFriendlyString(selectedPage.name)}/${tab.id}/${toSEOFriendlyString(tab.name)}`);
          }
        }
      }, 50);
    }
  };

  const showBackButton = searching || isFilterActive || isCategorySelected;

  if (showBackButton) {
    const onClick = () => {
      if (isCategorySelected) {
        goToLobby(
          history,
          selectedPage,
          tabs.find((t) => t.id == selectedTab),
        );
      } else {
        // Here we must clear both the query params and the redux state(search etc)
        dispatch(clearFilters());
        clearAllFilterParams();
      }
    };
    return (
      <>
        <div className={"container"}>
          <CasinoBonusFilter />
          <div className={"container categories-container categories-container--filter-back " + (isMobile ? `${"mobile"}` : "")}>
            <ul className={"navbar-nav flex-row casino-lobby-categories " + (isMobile ? `${"row"} ${"mobile"}` : "row")}>
              <li className={"nav-item"}>
                <a
                  className={"nav-link"}
                  onClick={() => onClick()}
                >
                  <Icon name="materialChevronLeft" />
                  <span className={"title"}>{t("casino.filter.back")}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className={"container"}>
          <div className={"row"}>
            <div className={"col-12"}>
              {selectedCategory && (
                <div
                  className={"filter-description"}
                  dangerouslySetInnerHTML={{
                    __html: t("casino.filter.showing-games-by-category", {
                      categoryName: getTranslation(lng, selectedCategory.name, mapToTranslations(selectedCategory.translations)),
                    }),
                  }}
                ></div>
              )}
              {!selectedCategory && (
                <div className={"filter-description"}>
                  {t("casino.filter.showing-games")}{" "}
                  {studioText && <span dangerouslySetInnerHTML={{ __html: t("casino.filter.from-studio", { studioText: studioText }) }}></span>}{" "}
                  {tagText && <span dangerouslySetInnerHTML={{ __html: t("casino.filter.with-features", { featureText: tagText }) }}></span>}{" "}
                  {searchValue && <span dangerouslySetInnerHTML={{ __html: t("casino.filter.matching-search", { searchText: searchValue }) }}></span>}
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className={"container"}>
      <div className={"container categories-container categories-container--tab-menu " + (isMobile ? `${"mobile"}` : "")}>
        <ul className={"navbar-nav flex-row casino-lobby-categories " + (isMobile ? `${"row"} ${"mobile"}` : "row")}>
          {tabs?.map((tab) => (
            <CategoryButton
              key={tab.id}
              active={tab.id === selectedTab}
              onClick={() => handleOnClick(tab)}
              category={tab}
            />
          ))}
        </ul>
      </div>
      <CasinoBonusFilter />
    </div>
  );
};

export default withRouter(CasinoTabMenu);
