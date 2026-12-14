import { HttpService } from "../http/HttpService";
import { RewardStatus, UserGameRewardQueryResult } from "../http/protocol";

export class UserRewardService {
  constructor(private http: HttpService) {}

  getRewards(): Promise<UserGameRewardQueryResult> {
    return this.http.post("/user-game-reward/list", { limit: 100, offset: 0, status: RewardStatus.NEW, excludeExpired: true });
  }

  getClaimableRewards(): Promise<UserGameRewardQueryResult> {
    // Sorted server-side so the 100-item cap never drops an earlier-expiring reward.
    return this.http.post("/user-game-reward/list", {
      limit: 100,
      offset: 0,
      status: RewardStatus.NEW,
      excludeExpired: true,
      orderBy: "expires",
      ascending: true,
    });
  }

  getAllRewards(): Promise<UserGameRewardQueryResult> {
    return this.http.post("/user-game-reward/list", { limit: 100, offset: 0, excludeExpired: true });
  }
  claimReward(rewardId: number): Promise<object> {
    return this.http.post("/user-game-reward/claim/" + rewardId, {});
  }

  marAllAsRead(): Promise<object> {
    return this.http.put("/user-game-reward/mark-all-as-read");
  }

  streamRewards(onChanged: () => void, signal: AbortSignal): Promise<void> {
    return this.http.openEventStream(
      "/user-game-reward/stream",
      (name) => {
        if (name === "rewards-changed") {
          onChanged();
        }
      },
      signal,
    );
  }
}
