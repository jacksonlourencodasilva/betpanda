import { HttpService } from "../http/HttpService";
import { BonusOffer, BonusSportsbookInfo, BonusUpcomingOffer, DepositRewardConfig, UserBonusListResponse, UserBonusView } from "../http/protocol";

export class UserBonusService {
  constructor(private http: HttpService) {}

  getActiveBonusOffers(): Promise<BonusOffer[]> {
    return this.http.get("/bonus/offers");
  }

  getNextBonuses(currency: string): Promise<BonusUpcomingOffer[]> {
    return this.http.get("/bonus/next/" + currency);
  }

  getNextDepositRewards(currency: string): Promise<DepositRewardConfig[]> {
    return this.http.get("/bonus/next-rewards/" + currency);
  }

  getActiveBonuses(): Promise<UserBonusView[]> {
    return this.http.get("/bonus/active");
  }

  getCasinoGamesByBonus(bonusId: number): Promise<{ [k: number]: number[] }> {
    return this.http.get("/bonus/casino-games/" + bonusId);
  }

  claimBonusOffer(offerId: number): Promise<UserBonusView> {
    return this.http.get("/bonus/claim/" + offerId);
  }

  cancelBonus(userBonusId?: number): Promise<void> {
    return this.http.get("/bonus/cancel/" + userBonusId);
  }

  cancelBonusOffer(offerId?: number): Promise<void> {
    return this.http.get("/bonus/cancel/offer/" + offerId);
  }

  cancelAllBonusOffers(): Promise<void> {
    return this.http.get("/bonus/cancel/offer/all");
  }

  listBonuses(): Promise<UserBonusListResponse> {
    return this.http.get("/bonus/list");
  }

  getSportsbookBonusInfo(currency: string): Promise<BonusSportsbookInfo> {
    return this.http.get(`/bonus/info/sportsbook/${currency}`);
  }
}
