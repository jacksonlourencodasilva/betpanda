import { HttpService } from "../http/HttpService";
import { LaunchUrl } from "../http/protocol";

export class RacingService {
  constructor(private http: HttpService) {}

  getGameLaunchUrl(currency: string, locale: string): Promise<LaunchUrl> {
    return this.http.get("/racebook/latrobet/launch/" + currency + "/" + locale);
  }

  getAnonymousGameLaunchUrl(locale: string): Promise<LaunchUrl> {
    return this.http.get("/racebook/latrobet/launch-anonymous/" + locale);
  }
}
