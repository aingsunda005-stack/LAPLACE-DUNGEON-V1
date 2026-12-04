using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Upgrade
{
    [CreateAssetMenu(fileName = "UpgradeConfig_Standard", menuName = "Laplace/Inventory/Equipment Upgrade Config")]
    public sealed class UpgradeConfig : ScriptableObject
    {
        [Header("Upgrade Bounds")]
        [Min(0)] public int minimumUpgradeLevel = 0;
        [Range(5, 25)] public int maximumUpgradeLevel = 20;

        [Header("Material & Protection IDs")]
        public string upgradeMaterialItemId = "upg_forge_stone";
        public string protectionItemId = "upg_protection_charm";

        [Header("Cost & Success Curves")]
        [Min(10)] public int baseGoldCost = 120;
        [Min(10)] public int goldPerLevelStep = 95;
        [Range(0.05f, 0.5f)] public float statGainPerUpgradeLevel = 0.12f;

        public void EvaluateStep(ItemInstance instance, ItemData data, ItemRarityData rarityTable, out int goldCost, out int materialCost, out float successChance, out int cap)
        {
            RarityDefinition rCfg = rarityTable != null ? rarityTable.GetConfig(data.rarity) : null;
            cap = Mathf.Min(maximumUpgradeLevel, rCfg != null ? rCfg.upgradeLimit : 10);
            int next = instance.upgradeLevel + 1;
            float rarityRankFactor = 0.85f + ((int)data.rarity + 1) * 0.22f;
            goldCost = Mathf.RoundToInt((baseGoldCost + next * goldPerLevelStep) * rarityRankFactor);
            materialCost = Mathf.Max(1, Mathf.CeilToInt(next / 2f));
            successChance = Mathf.Clamp(1.0f - instance.upgradeLevel * 0.055f, 0.25f, 0.98f);
        }
    }
}
