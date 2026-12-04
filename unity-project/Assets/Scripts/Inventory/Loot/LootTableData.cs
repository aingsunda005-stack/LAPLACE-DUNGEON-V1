using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.Multiplayer.Room;
using UnityEngine;

namespace Laplace.Game.Inventory.Loot
{
    public enum LootSourceCategory
    {
        NormalMonster,
        EliteMonster,
        MiniBoss,
        FinalBoss,
        DungeonChest,
    }

    [Serializable]
    public sealed class InventoryLootEntry
    {
        public string itemId;
        [Min(1)] public int minQuantity = 1;
        [Min(1)] public int maxQuantity = 1;
        [Range(0f, 1f)] public float dropChance = 0.25f;
        public ItemRarity rarity = ItemRarity.Common;
        public MonsterTier monsterType = MonsterTier.Normal;
        public DungeonDifficulty minDifficulty = DungeonDifficulty.Normal;
    }

    [CreateAssetMenu(fileName = "LootTable_New", menuName = "Laplace/Inventory/Loot Table Data")]
    public sealed class LootTableData : ScriptableObject
    {
        public LootSourceCategory sourceCategory = LootSourceCategory.NormalMonster;
        [Min(0)] public int minGoldDrop = 40;
        [Min(0)] public int maxGoldDrop = 120;
        public List<InventoryLootEntry> entries = new List<InventoryLootEntry>();
    }
}
