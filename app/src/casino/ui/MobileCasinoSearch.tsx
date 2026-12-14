import { t } from "../../i18n";
import React, { useEffect, useRef } from "react";
import "./MobileCasinoSearch.scss";
import ReactDOM from "react-dom";
import { useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router";
import { getSelectedPageId } from "../../selectors/casino-selectors";
import CasinoSearchResults from "./CasinoSearchResults";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { useCasinoSearch } from "./useCasinoSearch";

export enum SearchEvent {
  UP,
  DOWN,
  SELECT,
}

const SEARCH_QUERY_PARAM = "searchIsFocused";

const MobileCasinoSearch: React.FC = () => {
  const searchRef = useRef<HTMLInputElement>(null);
  const history = useHistory();
  const location = useLocation();
  const selectedPageId = useSelector(getSelectedPageId);
  const { searchInput, onChange, clear } = useCasinoSearch({ pageId: selectedPageId });
  const searchParams = new URLSearchParams(window.location.search);
  const isFocused = !!searchParams.get(SEARCH_QUERY_PARAM);
  const setIsFocused = (shouldBeFocused: boolean) => {
    if (shouldBeFocused) {
      searchParams.set(SEARCH_QUERY_PARAM, "true");
    } else {
      searchParams.delete(SEARCH_QUERY_PARAM);
    }

    history.push({
      ...location,
      search: searchParams.toString(),
    });
  };

  function handleFocus() {
    setTimeout(() => {
      window.scrollTo(0, 0);
    }, 200);
    setIsFocused(true);
  }

  function clearAndClose() {
    clear();
    setIsFocused(false);
  }

  function postEvent(e: SearchEvent) {
    window && window.postMessage({ type: "search", value: e }, "*");
  }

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

  useEffect(() => {
    if (isFocused) {
      document.body.classList.add("noscroll");
      window.scrollTo(0, 0);
    } else {
      document.body.classList.remove("noscroll");
    }
  }, [isFocused]);

  if (isFocused) {
    return (
      <Portal>
        <MobileCasinoSearchContent
          isFocused={isFocused}
          clearAndClose={clearAndClose}
        >
          <input
            ref={searchRef}
            onFocus={() => handleFocus()}
            autoFocus={true}
            onChange={onChange}
            onKeyDown={(e) => handleDown(e as unknown as KeyboardEvent)}
            value={searchInput}
            className={"form-control"}
            placeholder={t("search.placeholder")}
          />
        </MobileCasinoSearchContent>
      </Portal>
    );
  }

  return (
    <>
      <MobileCasinoSearchContent
        isFocused={isFocused}
        clearAndClose={clearAndClose}
      >
        <input
          ref={searchRef}
          onFocus={() => handleFocus()}
          onChange={onChange}
          onKeyDown={(e) => handleDown(e as unknown as KeyboardEvent)}
          value={searchInput}
          className={"form-control"}
          placeholder={t("search.placeholder")}
        />
      </MobileCasinoSearchContent>
    </>
  );
};

type MobileCasinoSearchContentProps = {
  isFocused: boolean;
  clearAndClose: () => void;
  children: React.ReactNode;
};

const MobileCasinoSearchContent = ({ isFocused, clearAndClose, children }: MobileCasinoSearchContentProps) => {
  return (
    <div className={"mobile-search" + (isFocused ? " focused" : "")}>
      <div className={"search-container float-right"}>
        <div className="input-group">
          {children}
          <span className="input-group-append">
            {isFocused ? (
              <button
                type="button"
                onClick={() => clearAndClose()}
              >
                <Icon name="materialClose" />
              </button>
            ) : (
              <button type="button">
                <Icon name="materialSearch" />
              </button>
            )}
          </span>
        </div>
      </div>
      <CasinoSearchResults />
    </div>
  );
};

const Portal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return ReactDOM.createPortal(children, document.body);
};

export default MobileCasinoSearch;
