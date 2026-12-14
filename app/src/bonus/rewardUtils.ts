import { RewardType, UserGameReward } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";

export const REWARD_FETCH_RETRY_DELAY_MS = 1500;

export function findRewardByType(rewards: UserGameReward[] | undefined, type: RewardType): UserGameReward | undefined {
  return rewards?.filter((r) => r.rewardTemplate?.rewardType === type).sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
}

export async function fetchRewardWithRetry(rewardType: RewardType): Promise<UserGameReward | undefined> {
  let result = await getContainer().getUserRewardService().getAllRewards();
  let reward = findRewardByType(result.items, rewardType);

  if (!reward) {
    await new Promise<void>((resolve) => setTimeout(resolve, REWARD_FETCH_RETRY_DELAY_MS));
    result = await getContainer().getUserRewardService().getAllRewards();
    reward = findRewardByType(result.items, rewardType);
  }

  return reward;
}
