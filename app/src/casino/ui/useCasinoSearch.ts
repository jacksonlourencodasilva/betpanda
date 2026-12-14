import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { getSearchValue } from "../../selectors/casino-selectors";
import { useDoLobbySearch } from "./LobbySearch";

const DEFAULT_DEBOUNCE_MS = 300;

export interface UseCasinoSearchOptions {
  debounceMs?: number;
  pageId?: number;
}

export interface UseCasinoSearchResult {
  searchInput: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  clear: () => void;
}

/**
 * Shared casino search hook.
 *
 * Owns the local controlled-input string, debounces the lobby-search dispatch
 * with a unified 300 ms window, cancels pending dispatches on `clear()` and on
 * unmount, and mirrors the Redux `searchValue` back into the local input when
 * the store flips it to "" (e.g. navigation, programmatic clears).
 *
 * NOTE: this hook intentionally manages its own timer via a ref rather than
 * using the `debounce` utility from `utils.ts`. The utility does not expose a
 * cancel handle, and we need cancellation for `clear()` and unmount semantics.
 */
export function useCasinoSearch(opts: UseCasinoSearchOptions = {}): UseCasinoSearchResult {
  const { debounceMs = DEFAULT_DEBOUNCE_MS, pageId } = opts;

  const [searchInput, setSearchInput] = useState<string>("");
  const doLobbySearch = useDoLobbySearch();
  const reduxSearchValue = useSelector(getSearchValue);

  // Keep the latest dispatcher in a ref so the debounced timer always fires
  // with the current dispatcher identity (which changes per render based on
  // URL filter state) without resetting on every render. pageId is captured
  // at type time inside onChange (see below), not via a ref, so a navigation
  // mid-debounce does not redirect the pending dispatch to the new page.
  const doLobbySearchRef = useRef(doLobbySearch);
  doLobbySearchRef.current = doLobbySearch;

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPending = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const onChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Capture pageId at type time so a mid-debounce page navigation does not
      // misroute the pending dispatch to the new page.
      const pageIdAtTypeTime = pageId;
      setSearchInput(value);
      cancelPending();
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        doLobbySearchRef.current(value, pageIdAtTypeTime);
      }, debounceMs);
    },
    [cancelPending, debounceMs, pageId],
  );

  const clear = useCallback(() => {
    cancelPending();
    setSearchInput("");
    // clear() reflects an explicit user intent ("clear search now"); applying it
    // to the current pageId (closure value) is the correct behaviour.
    doLobbySearchRef.current("", pageId);
  }, [cancelPending, pageId]);

  // Mirror existing CasinoSearch.componentDidUpdate quirk: if Redux searchValue
  // transitions to "" while local input is non-empty, reset local input. We
  // only react to the transition (not the steady state) so that local typing
  // — which keeps Redux at "" until the debounce fires — is not stomped.
  const prevReduxSearchValueRef = useRef<string | undefined>(reduxSearchValue);
  useEffect(() => {
    const prev = prevReduxSearchValueRef.current;
    prevReduxSearchValueRef.current = reduxSearchValue;
    if (prev !== "" && reduxSearchValue === "" && searchInput !== "") {
      setSearchInput("");
    }
  }, [reduxSearchValue, searchInput]);

  // Cancel any pending dispatch on unmount.
  useEffect(() => {
    return () => {
      cancelPending();
    };
  }, [cancelPending]);

  return { searchInput, onChange, clear };
}
