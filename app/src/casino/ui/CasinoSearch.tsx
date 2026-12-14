import React from "react";
import { useSelector } from "react-redux";
import { t } from "../../i18n";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { getSelectedPageId, getSelectedPageName } from "../../selectors/casino-selectors";
import { useCasinoSearch } from "./useCasinoSearch";

export enum SearchEvent {
  UP,
  DOWN,
  SELECT,
}

function postEvent(e: SearchEvent) {
  window && window.postMessage({ type: "search", value: e }, "*");
}

const CasinoSearch: React.FC = () => {
  const selectedPageName = useSelector(getSelectedPageName);
  const selectedPageId = useSelector(getSelectedPageId);
  const { searchInput, onChange, clear } = useCasinoSearch({ pageId: selectedPageId });

  function handleDown(e: KeyboardEvent) {
    if (e.keyCode == 27) {
      clear();
    } else if (e.keyCode == 40) {
      postEvent(SearchEvent.DOWN);
    } else if (e.keyCode == 38) {
      postEvent(SearchEvent.UP);
    } else if (e.keyCode == 13) {
      postEvent(SearchEvent.SELECT);
    }
  }

  return (
    <div className={"search-container"}>
      <div className="input-group">
        <input
          className={"form-control"}
          onKeyDown={(e) => handleDown(e as unknown as KeyboardEvent)}
          onChange={onChange}
          value={searchInput}
          placeholder={t("search.placeholder", { page: selectedPageName })}
        />
        <span className="input-group-append">
          {(!searchInput || searchInput.length == 0) && (
            <button type="button">
              <Icon name="materialSearch" />
            </button>
          )}
          {searchInput && searchInput.length > 0 && (
            <button
              type="button"
              onClick={() => clear()}
            >
              <Icon name="materialDelete" />
            </button>
          )}
        </span>
      </div>
    </div>
  );
};

export default CasinoSearch;
