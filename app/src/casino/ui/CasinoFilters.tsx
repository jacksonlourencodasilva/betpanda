import "./CasinoFilters.scss";
import React, { useEffect, useRef, useState } from "react";
import ScrollContainer from "../../core/ui/atoms/ScrollContainer/ScrollContainer";
import { useSelector } from "react-redux";
import { CasinoStudio, GameTag } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState } from "../../RootReducer";
import { getFilteredGames } from "../../selectors/casino-selectors";
import { getTranslation, Translation } from "../../Translator";
import { MenuCloseButton } from "../../ui/navigation/Menu";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { useCasinoFilterParams } from "./CasinoFilterParams";

interface State {
  showStudioFilter?: boolean;
  showFeatureFilter?: boolean;
}
export const CasinoFilters = () => {
  const casinoFilterContainer = useRef<HTMLDivElement>(null);
  const isMobile = useSelector((app: AppState) => app.settings.mobile);
  const [state, setState] = useState<State>({
    showStudioFilter: false,
    showFeatureFilter: false,
  });
  const { filterProviders, filterFeatures, selectedProviders: selectedStudioIds, selectedFeatures: selectedTagIds } = useCasinoFilterParams();
  const games = useSelector((state: AppState) => getFilteredGames(state, selectedStudioIds, selectedTagIds)) ?? [];
  const tags = games.availableTags;
  const disallowedStudios = games.restrictedStudios;
  const studios = games.availableStudios;
  const scrollToFit = () => {
    const offset = 75;
    const filterHeight = 485;

    if (!(document.querySelector("#pageContainer")?.classList?.contains("mobile") ?? true)) {
      const viewportHeight = window.innerHeight;
      const startPosition = (casinoFilterContainer?.current?.getBoundingClientRect()?.top ?? 0) + window.scrollY;
      const endPosition = startPosition + filterHeight;
      const scrollingNeeded = endPosition > viewportHeight + window.scrollY;
      const toScroll = startPosition - offset;
      if (scrollingNeeded) {
        window.scrollTo({ top: toScroll, behavior: "smooth" });
      }
    }
  };
  const showProviderFilter = () => {
    scrollToFit();
    setState({ showStudioFilter: true });
  };
  const showFeaturesFilter = () => {
    scrollToFit();
    setState({ showFeatureFilter: true });
  };

  return (
    <>
      <div className={"container"}>
        <div
          className={"casino-filters-container"}
          id={"casinoFiltersContainer"}
          ref={casinoFilterContainer}
        >
          {!isMobile && <div className={"casino-filter filter-games-label"}>{t("casino.filter.show-games-by")}</div>}
          <div
            className={"casino-filter " + (selectedStudioIds.length > 0 ? "active" : "")}
            onClick={() => showProviderFilter()}
          >
            {t("casino.filter.providers")} <Icon name="materialArrowDropDown" />
          </div>
          {tags.length > 0 && (
            <div
              className={"casino-filter " + (selectedTagIds.length > 0 ? "active" : "")}
              onClick={() => showFeaturesFilter()}
            >
              {t("casino.filter.features")} <Icon name="materialArrowDropDown" />
            </div>
          )}
        </div>
      </div>
      {state.showStudioFilter && (
        <FilterComponent
          title={t("casino.filter.providers")}
          onClose={() => setState({ showStudioFilter: false })}
          className={"studio-filter"}
          isMobile={isMobile}
          popularItems={studios.filter((s) => s.popular).map((s) => toFilterItem(s))}
          items={studios?.map((s) => toFilterItem(s))}
          disallowedItems={disallowedStudios?.map((s: CasinoStudio) => toFilterItem(s))}
          selectItem={(ids: number[]) => filterProviders(ids)}
          selectedItems={selectedStudioIds}
        />
      )}
      {state.showFeatureFilter && (
        <FilterComponent
          title={t("casino.filter.features")}
          onClose={() => setState({ showStudioFilter: false })}
          className={"feature-filter"}
          isMobile={isMobile}
          items={tags?.map((s) => toFilterItemGameTag(s))}
          selectItem={(ids: number[]) => filterFeatures(ids)}
          selectedItems={selectedTagIds}
        />
      )}
    </>
  );
};
const toFilterItemGameTag = (s: GameTag): FilterItem => {
  const translations: Translation[] = [];

  if (s.translations) {
    Object.keys(s.translations).forEach((k) => {
      if (s.translations) {
        translations.push({ lng: k, value: s.translations[k] });
      }
    });
  }
  return {
    id: s.id ?? 0,
    name: getTranslation(getContainer().getSettingsService().getActiveLocale().code, s.name, translations) ?? "",
    icon: toTagIcon(s),
  };
};
const toFilterItem = (s: CasinoStudio): FilterItem => {
  return { id: s.id ?? 0, name: s.name ?? "", icon: toStudioLogo(s) };
};
const toTagIcon = (s?: GameTag) => {
  if (!s?.nameId) {
    return "";
  }
  return "tag-" + s.nameId;
};
const toStudioLogo = (s?: CasinoStudio) => {
  if (!s?.icon) {
    return "";
  }
  return "studio-" + s.icon;
};

export interface FilterItem {
  id: number;
  icon: string;
  name: string;
}
export const FilterComponent = (props: {
  title: string;
  onClose: () => void;
  items?: FilterItem[];
  disallowedItems?: FilterItem[];
  popularItems?: FilterItem[];
  selectedItems: number[];
  selectItem: (ids: number[]) => void;
  className?: string;
  isMobile?: boolean;
}) => {
  const container = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  const handleClick = (e: Event) => {
    if (!e.target || container?.current?.contains(e.target as Node)) {
      return;
    }
    props.onClose();
    e.preventDefault();
    e.stopPropagation();
  };

  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<number[]>(props.selectedItems);
  const [currentlySelected, setCurrentlySelected] = useState<number[]>(props.selectedItems);

  const isSelected = (studioId: number) => {
    return !!selected.find((s) => s === studioId);
  };
  const isCurrentlySelected = (studioId: number) => {
    return !!currentlySelected.find((s) => s === studioId);
  };
  const apply = () => {
    props.selectItem(selected);
    //Set selected here only and use this list
    setCurrentlySelected(selected);
    props.onClose();
  };

  const toggle = (id?: number) => {
    if (typeof id == "undefined") {
      return;
    }
    const current = selected.concat();
    const index = current.indexOf(id);
    if (index >= 0) {
      current.splice(index, 1);
    } else {
      current.push(id);
    }
    setSelected(current);
  };
  const clearSelected = (e: React.MouseEvent) => {
    e.preventDefault();
    setSelected([]);
  };
  //register click listeners to close filters when clicking outside
  useEffect(() => {
    if (props.isMobile) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.marginRight = scrollbarWidth + "px";
    } else {
      searchInput?.current?.focus();
    }
    document.addEventListener("mousedown", handleClick, false);
    document.addEventListener("touchend", handleClick, false);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("touchend", handleClick);
      if (props.isMobile) {
        document.body.style.overflow = "";
        document.body.style.marginRight = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const disallowedItems = props.disallowedItems ?? [];
  const filteredDisallowedItems = props.disallowedItems?.filter((s) => s.name?.toLocaleLowerCase().indexOf(filter.toLocaleLowerCase()) != -1) ?? [];
  const filteredItems = props.items?.filter((s) => s.name?.toLocaleLowerCase().indexOf(filter.toLocaleLowerCase()) != -1) ?? [];
  return (
    <div
      className={"filter-container " + (props.className ?? "")}
      ref={container}
    >
      <div className={"filter-title-row"}>
        <div
          className={"close-container"}
          onClick={() => props.onClose?.()}
        >
          <MenuCloseButton />
        </div>
        <div className={"filter-title"}>{props.title}</div>
      </div>

      <div className={"search-studio"}>
        <input
          ref={searchInput}
          className={"form-control"}
          placeholder={t("casino.filter.search")}
          value={filter}
          onChange={(e) => setFilter(e.target.value ?? "")}
        />
      </div>
      <div className={"filter-scroll-container"}>
        <ScrollContainer>
          <div className={"filter-scroll-inner"}>
            {filter.length == 0 && (props.selectedItems?.length ?? 0) > 0 && (
              <div className={"studio-container"}>
                <div className={"section-title with-action"}>
                  <span className={"title"}>{t("casino.filter.selected")}</span>
                  <span
                    className="clear-all"
                    onClick={(e) => clearSelected(e as unknown as React.MouseEvent<HTMLDivElement>)}
                  >
                    <Icon name="materialDelete" />
                    <span className={"action-text"}> {t("casino.filter.clear")}</span>
                  </span>
                </div>
                {filteredItems.map((s: FilterItem) => {
                  if (s.id && isCurrentlySelected(s.id)) {
                    return (
                      <FilterItem
                        key={s.id}
                        s={s}
                        toggle={toggle}
                        isSelected={isSelected}
                      />
                    );
                  }
                })}
              </div>
            )}
            {/*POPULAR*/}
            {filter.length == 0 && (props.popularItems?.length ?? 0) > 0 && (
              <div className={"studio-container"}>
                <div className={"section-title"}>{t("casino.filter.popular")}</div>
                {props.popularItems
                  ?.filter((s) => !isCurrentlySelected(s.id))
                  .map((s: FilterItem) => (
                    <FilterItem
                      key={s.id}
                      s={s}
                      toggle={toggle}
                      isSelected={isSelected}
                    />
                  ))}
              </div>
            )}
            {/*ALL*/}
            <div className={"studio-container"}>
              <div className={"section-title"}>{filter.length == 0 ? t("casino.filter.all") : t("casino.filter.results")}</div>
              {filteredItems
                .filter((s) => !isCurrentlySelected(s.id))
                .map((s: FilterItem) => (
                  <FilterItem
                    key={s.id}
                    s={s}
                    toggle={toggle}
                    isSelected={isSelected}
                  />
                ))}
              {filter.length > 0 && filteredItems.length == 0 && <div className={"no-results"}>{t("casino.filter.no-match", { filter: filter })}</div>}
              {(filteredDisallowedItems.length > 0 || (filter.length == 0 && disallowedItems.length > 0)) && (
                <>
                  <div className={"section-title"}>{t("casino.filter.country-restriction")}</div>
                  <div className={"section-help"}>{t("casino.filter.country-restriction-help")}</div>
                  <div className={"disallowed"}>
                    {filter.length > 0 &&
                      filteredDisallowedItems.map((s: FilterItem) => (
                        <FilterItem
                          key={"d" + s.id}
                          s={s}
                          // eslint-disable-next-line @typescript-eslint/no-empty-function
                          toggle={() => {}}
                          isSelected={() => false}
                        />
                      ))}
                    {filter.length == 0 &&
                      disallowedItems.map((s: FilterItem) => (
                        <FilterItem
                          s={s}
                          key={"d" + s.id}
                          // eslint-disable-next-line @typescript-eslint/no-empty-function
                          toggle={() => {}}
                          isSelected={() => false}
                        />
                      ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </ScrollContainer>
      </div>
      <div className={"action-container"}>
        <a
          className={"btn btn-primary full-width"}
          onClick={() => apply()}
        >
          {t("casino.filter.apply")}
        </a>
      </div>
    </div>
  );
};
const FilterItem = (props: { s: FilterItem; isSelected: (id: number) => boolean; toggle: (id: number) => void }) => (
  <div
    key={props.s.id}
    className={"studio-item " + (props.s.id && props.isSelected(props.s.id) ? "active" : "")}
    onClick={() => props.s.id && props.toggle(props.s.id)}
  >
    <div className={"studio-image"}>
      <i className={"studio-logo " + props.s.icon}></i>
    </div>
    <div className={"studio-name"}>{props.s.name}</div>
  </div>
);
