import { HttpService } from "../http/HttpService";
import {
  CasinoAdminLocaleSeo,
  CasinoGameLocaleSeo,
  CasinoLobby,
  CasinoLobbyCategory,
  CasinoSortedLobby,
  CasinoStudioGames,
  JackpotList,
  LaunchCasinoGameResponse,
} from "../http/protocol";

export class CasinoService {
  constructor(private http: HttpService) {}

  getCasinoGames(): Promise<CasinoLobby> {
    return this.http.get("/casino/lobby");
  }

  getSortedLobby(): Promise<CasinoSortedLobby> {
    return this.http.get("/casino/v2/lobby");
  }

  /** One studio and its games, without the full lobby. */
  getStudioGames(studioName: string): Promise<CasinoStudioGames> {
    return this.http.get<CasinoStudioGames>("/casino/v2/studio-games?name=" + encodeURIComponent(studioName));
  }

  getGameLaunchUrl(gameId: string, currency: string, mobile?: boolean, language?: string): Promise<LaunchCasinoGameResponse> {
    return this.http.get("/casino/launch/" + gameId + "/" + currency + "/" + (mobile ? "true" : "false") + "/" + language);
  }

  getDemoGameLaunchUrl(gameId: string, language?: string, mobile?: boolean): Promise<LaunchCasinoGameResponse> {
    return this.http.get("/casino/launch-demo/" + gameId + "/" + language + "/" + (mobile ? "true" : "false"));
  }

  getJackpots(): Promise<JackpotList> {
    return this.http.get<JackpotList>("/casino/jackpots");
  }

  getCategory(id: number): Promise<CasinoLobbyCategory> {
    return this.http.get<CasinoLobbyCategory>("/casino/category/" + id);
  }

  /** Admin SEO for casino page tabs in one locale; a tab without an entry has none set. */
  getCasinoAdminSeo(locale: string): Promise<CasinoAdminLocaleSeo> {
    return this.http.get<CasinoAdminLocaleSeo>("/casino/seo/" + encodeURIComponent(locale));
  }

  /** Admin SEO for one game in one locale, with the game's canonical overrides for every locale. */
  getCasinoGameSeo(gameId: number, locale: string): Promise<CasinoGameLocaleSeo> {
    return this.http.get<CasinoGameLocaleSeo>("/casino/game/" + gameId + "/seo/" + encodeURIComponent(locale));
  }
}
