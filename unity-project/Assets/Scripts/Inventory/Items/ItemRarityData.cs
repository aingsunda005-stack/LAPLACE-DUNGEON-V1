using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Items
{
    public enum ItemRarity
    {
        Common = 0,
        Uncommon = 1,
        Rare = 2,
        Epic = 3,
        Legendary = 4,
        Mythic = 5,
    }

    [Serializable]
    public sealed class RarityDefinition
    {
        public ItemRarity rarity;
        public string displayName;
        public Color uiColor = Color.gray;
        public Color borderColor = Color.white;
        [Range(0f, 1f)] public float dropProbability = 0.1f;
        [Min(1f)] public float statMultiplier = 1f;
        [Range(1, 25)] public int upgradeLimit = 5;
        public GameObject optionalVisualEffectPrefab;
    }

    /// <summary>
    /// Central ScriptableObject holding rarity rules across Inventory, Equipment, Upgrade, and Loot Tables.
    /// </summary>
    [CreateAssetMenu(fileName = "RarityTable_Default", menuName = "Laplace/Inventory/Item Rarity Table")]
    public sealed class ItemRarityData : ScriptableObject
    {
        [SerializeField] private List<RarityDefinition> rarities = new List<RarityDefinition>();

        public IReadOnlyList<RarityDefinition> Rarities => rarities;

        public RarityDefinition GetConfig(ItemRarity rarity)
        {
            for (int i = 0; i < rarities.Count; i++)
            {
                if (rarities[i].rarity == rarity) return rarities[i];
            }
            return new RarityDefinition
            {
                rarity = rarity,
                displayName = rarity.ToString(),
                uiColor = Color.white,
                borderColor = Color.white,
                dropProbability = 0.05f,
                statMultiplier = 1f + (int)rarity * 0.25f,
                upgradeLimit = 5 + (int)rarity * 3,
            };
        }

        public bool ValidateDropProbabilities(out float totalSum, out string error)
        {
            totalSum = 0f;
            error = string.Empty;
            for (int i = 0; i < rarities.Count; i++)
            {
                RarityDefinition cfg = rarities[i];
                if (cfg.dropProbability < 0f || cfg.dropProbability > 1f)
                {
                    error = $"Probability out of range [0..1] for {cfg.rarity}.";
                    return false;
                }
                if (cfg.statMultiplier < 1f || cfg.upgradeLimit < 1)
                {
                    error = $"Invalid statMultiplier or upgradeLimit for {cfg.rarity}.";
                    return false;
                }
                totalSum += cfg.dropProbability;
            }
            if (Mathf.Abs(totalSum - 1f) > 0.015f)
            {
                error = $"Drop probabilities must sum near 1.0 (currently {totalSum:F3}).";
                return false;
            }
            return true;
        }
    }
}
