import React from "react";
import { t } from "../../i18n";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import "./CasinoSearch.scss";
import { useCasinoSearch } from "./useCasinoSearch";

export enum SearchEvent {
  UP,
  DOWN,
  SELECT,
}

function postEvent(e: SearchEvent) {
  window && window.postMessage({ type: "search", value: e }, "*");
}

const InGameCasinoSearch: React.FC = () => {
  const { searchInput, onChange, clear } = useCasinoSearch({ debounceMs: 100 });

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
    <div className={"search-container in-game"}>
      <div className="search-group">
        <input
          onKeyDown={(e) => handleDown(e as unknown as KeyboardEvent)}
          onChange={onChange}
          value={searchInput}
          placeholder={t("search.placeholder")}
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

export default InGameCasinoSearch;
