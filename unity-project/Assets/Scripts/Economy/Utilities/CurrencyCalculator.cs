using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Utilities
{
    public static class CurrencyCalculator
    {
        public static long ComputePurchaseTotal(int unitBuyPrice, int quantity)
        {
            int safeQty = Mathf.Clamp(quantity, 1, 99);
            return (long)Mathf.Max(0, unitBuyPrice) * safeQty;
        }

        public static int ComputeUnitSellGold(ItemDefinition definition, int upgradeLevel, EconomyConfig config)
        {
            if (definition == null || definition.category == ItemCategory.QuestItems)
                return 0;

            if (config != null && config.TryGetPriceOverride(definition.itemId, out var custom))
            {
                if (!custom.isSellable || custom.sellPrice <= 0) return 0;
                int bonus = upgradeLevel > 0 ? upgradeLevel * config.upgradeBonusSellGoldPerLevel : 0;
                return custom.sellPrice + bonus;
            }

            if (definition.sellValueGold <= 0) return 0;
            int upgradeStep = config != null ? config.upgradeBonusSellGoldPerLevel : 45;
            return definition.sellValueGold + Mathf.Max(0, upgradeLevel) * upgradeStep;
        }
    }
}
