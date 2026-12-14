import { CasinoGameInfo, RewardType, UserGameReward } from "../http/protocol";

/**
 * A free-spins reward can't be used unless its game is in the player's loaded lobby, so it is hidden
 * until that game is available.
 */
export const isRewardVisible = (reward: UserGameReward, games?: { [index: string]: CasinoGameInfo }): boolean =>
  reward.rewardTemplate?.rewardType !== RewardType.freespins || !!games?.[String(reward.gameId ?? -1)];
