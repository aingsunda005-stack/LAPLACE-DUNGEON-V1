using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Rewards
{
    public enum TreasureChestTier
    {
        Normal = 0,
        Rare = 1,
        Epic = 2,
        Legendary = 3,
        DungeonCompletion = 4,
        SecretRoom = 5,
        Boss = 6
    }

    [Serializable]
    public struct TreasureTierRewardConfig
    {
        public TreasureChestTier tier;
        public int minGold;
        public int maxGold;
        [Range(0f, 1f)] public float diamondChance;
        public int minDiamond;
        public int maxDiamond;
        public string guaranteedItemId;
        public int guaranteedItemQuantity;
    }

    [Serializable]
    public struct DailyRewardEntry
    {
        [Range(1, 7)] public int day;
        public string title;
        public int goldAmount;
        public int diamondAmount;
        public string itemId;
        public int itemQuantity;
        public bool isRareEquipmentChest;
    }

    [Serializable]
    public struct QuestRewardEntry
    {
        public string questId;
        public string title;
        public int goldReward;
        public int diamondReward;
        public string itemId;
        public int itemQuantity;
    }

    [Serializable]
    public class DailyProgressSnapshot
    {
        public int currentStreakDay = 1;
        public int completedCycles;
        public string lastClaimUtcDay = string.Empty;
        public List<int> claimedDaysInCycle = new List<int>();
    }

    [CreateAssetMenu(fileName = "RewardData_Table", menuName = "Laplace/Economy/Reward Data Table")]
    public class RewardData : ScriptableObject
    {
        [Header("Treasure Chest Tables")]
        public List<TreasureTierRewardConfig> treasureTables = new List<TreasureTierRewardConfig>();

        [Header("7-Day Daily Calendar")]
        public List<DailyRewardEntry> dailyCalendar = new List<DailyRewardEntry>();

        [Header("Quest Reward Definitions")]
        public List<QuestRewardEntry> questRewards = new List<QuestRewardEntry>();
    }
}
