import { HttpService } from "../http/HttpService";
import { LaunchUrl, PokerPlayerCount } from "../http/protocol";

export class PokerService {
  constructor(private http: HttpService) {}

  getGameLaunchUrl(currency?: string): Promise<LaunchUrl> {
    const query = currency ? "?currency=" + encodeURIComponent(currency) : "";
    return this.http.get("/poker/launch" + query);
  }

  getPokerPlayerCount(): Promise<PokerPlayerCount> {
    return this.http.get("/poker/playercount");
  }
}
