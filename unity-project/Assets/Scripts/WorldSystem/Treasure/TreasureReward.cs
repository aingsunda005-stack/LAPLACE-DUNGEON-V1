using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Treasure
{
    [Serializable]
    public struct TreasureRewardSnapshot
    {
        public ChestTier tier;
        public int goldAmount;
        public int bonusExp;
        public string rewardTokenId;
        public int keyCount;
    }

    /// <summary>
    /// Modular ScriptableObject defining configurable treasure chest rewards without coupling to a full inventory system yet.
    /// </summary>
    [CreateAssetMenu(fileName = "TreasureReward_New", menuName = "Laplace/World System/Treasure Reward", order = 51)]
    public sealed class TreasureReward : ScriptableObject
    {
        public int goldAmount = 150;
        public int bonusExp = 120;
        public string rewardTokenId = "relic_crypt_shard";
        public int keyCount;

        public TreasureRewardSnapshot CreateSnapshot(ChestTier tier)
        {
            return new TreasureRewardSnapshot
            {
                tier = tier,
                goldAmount = goldAmount,
                bonusExp = bonusExp,
                rewardTokenId = rewardTokenId,
                keyCount = keyCount
            };
        }

        public static TreasureRewardSnapshot CreateDefaultSnapshot(ChestTier tier)
        {
            int gold = tier switch
            {
                ChestTier.Rare => 300,
                ChestTier.Epic => 650,
                ChestTier.Legendary => 1200,
                _ => 120
            };

            return new TreasureRewardSnapshot
            {
                tier = tier,
                goldAmount = gold,
                bonusExp = gold / 2,
                rewardTokenId = $"token_{tier.ToString().ToLowerInvariant()}",
                keyCount = 0
            };
        }
    }
}
