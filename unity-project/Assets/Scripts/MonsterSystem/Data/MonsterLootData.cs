using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum LootRarity
    {
        Common,
        Uncommon,
        Rare,
        Epic,
        Legendary
    }

    [Serializable]
    public struct LootDropEntry
    {
        public string itemId;
        public string itemName;
        public LootRarity rarity;
        [Range(0f, 1f)] public float dropChance;
        [Min(1)] public int minQuantity;
        [Min(1)] public int maxQuantity;
        public Sprite icon;
        public GameObject pickupPrefab;
    }

    [CreateAssetMenu(
        fileName = "MonsterLoot_New",
        menuName = "Laplace/Monster System/Monster Loot Data")]
    public sealed class MonsterLootData : ScriptableObject
    {
        [Header("Currency & EXP")]
        [Min(0)] public int expReward = 95;
        [Min(0)] public int minGold = 18;
        [Min(0)] public int maxGold = 34;
        public bool requireServerVerificationForRareDrops = true;

        [Header("Item Drop Table")]
        public List<LootDropEntry> entries = new List<LootDropEntry>();
    }
}
