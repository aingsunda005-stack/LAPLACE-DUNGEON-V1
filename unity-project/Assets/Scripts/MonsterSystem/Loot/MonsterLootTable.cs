using System;
using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Loot
{
    [Serializable]
    public struct RolledLootDrop
    {
        public string ItemId;
        public string ItemName;
        public LootRarity Rarity;
        public int Quantity;
        public int Gold;
        public int Exp;
        public string ServerValidationPayload;
    }

    public static class MonsterLootTable
    {
        public static List<RolledLootDrop> RollDrops(MonsterLootData table, string monsterId)
        {
            List<RolledLootDrop> results = new List<RolledLootDrop>();
            if (table == null) return results;

            int gold = UnityEngine.Random.Range(table.minGold, Mathf.Max(table.minGold, table.maxGold) + 1);
            int exp = Mathf.Max(0, table.expReward);

            for (int i = 0; i < table.entries.Count; i++)
            {
                LootDropEntry entry = table.entries[i];
                if (UnityEngine.Random.value <= entry.dropChance)
                {
                    int qty = UnityEngine.Random.Range(entry.minQuantity, Mathf.Max(entry.minQuantity, entry.maxQuantity) + 1);
                    results.Add(new RolledLootDrop
                    {
                        ItemId = entry.itemId,
                        ItemName = entry.itemName,
                        Rarity = entry.rarity,
                        Quantity = qty,
                        Gold = i == 0 ? gold : 0,
                        Exp = i == 0 ? exp : 0,
                        ServerValidationPayload = $"{monsterId}|{entry.itemId}|{entry.rarity}|{qty}|{gold}|{exp}"
                    });
                }
            }

            if (results.Count == 0 && (gold > 0 || exp > 0))
            {
                results.Add(new RolledLootDrop
                {
                    ItemId = "gold_pouch",
                    ItemName = "Dungeon Gold Pouch",
                    Rarity = LootRarity.Common,
                    Quantity = 1,
                    Gold = gold,
                    Exp = exp,
                    ServerValidationPayload = $"{monsterId}|gold_pouch|Common|1|{gold}|{exp}"
                });
            }

            return results;
        }
    }
}
