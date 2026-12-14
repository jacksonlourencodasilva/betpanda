import { useEffect } from "react";
import { CasinoGameLocaleSeo } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";
import { AppState, useAppDispatch, useAppSelector } from "../../RootReducer";
import { fetchCasinoGameSeo } from "../CasinoActions";
import { isCasinoGameSeoReady } from "../casinoSeo";

export interface CasinoGameSeoResultType {
  /**
   * The game's admin SEO: the head fields in the active locale, and its canonical overrides in every
   * locale, since each hreflang alternate takes its own locale's. Undefined until loaded, or when it failed.
   */
  seo?: CasinoGameLocaleSeo;
  /** True once the admin SEO has answered for this game and locale, so the crawler snapshot may be taken. */
  ready: boolean;
}

/** Loads a game's admin SEO for the active locale. Waits while the game id is still unknown. */
export const useCasinoGameSeo = (gameId: number | undefined): CasinoGameSeoResultType => {
  const dispatch = useAppDispatch();
  const gameSeo = useAppSelector((app: AppState) => app.casino.gameSeo);
  const activeLocale = getContainer().getSettingsService().getActiveLocale().code;

  // The fetch is dispatched in an effect, so the first render after a game or locale switch still holds the previous one.
  const ready = isCasinoGameSeoReady(gameSeo, gameId, activeLocale);
  const seo = ready ? gameSeo?.data : undefined;

  useEffect(() => {
    if (gameId !== undefined) {
      dispatch(fetchCasinoGameSeo(gameId, activeLocale));
    }
  }, [dispatch, gameId, activeLocale]);

  return { seo, ready };
};
