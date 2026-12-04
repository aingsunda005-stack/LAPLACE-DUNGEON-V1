using Laplace.Economy.Currency;
using Laplace.Economy.Shop;
using Laplace.Inventory.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Core
{
    public static class EconomyValidator
    {
        public static bool ValidatePurchase(
            CurrencyManager currencies,
            InventoryManager inventory,
            ShopItemData shopItem,
            int quantity,
            int remainingStock,
            int playerLevel,
            out string failureReason)
        {
            failureReason = string.Empty;

            if (shopItem == null)
            {
                failureReason = "Invalid shop item reference.";
                return false;
            }
            if (quantity < 1 || quantity > 99)
            {
                failureReason = "Quantity must be between 1 and 99.";
                return false;
            }
            if (shopItem.isCosmeticSkin && quantity != 1)
            {
                failureReason = "Cosmetic skins can only be unlocked once.";
                return false;
            }
            if (playerLevel < shopItem.requiredLevel)
            {
                failureReason = $"Requires Level {shopItem.requiredLevel}.";
                return false;
            }
            if (remainingStock >= 0 && quantity > remainingStock)
            {
                failureReason = $"Insufficient shop stock ({remainingStock} left).";
                return false;
            }

            long totalCost = (long)shopItem.buyPrice * quantity;
            if (currencies == null || !currencies.HasSufficientBalance(shopItem.currencyType, totalCost))
            {
                failureReason = $"Insufficient {shopItem.currencyType} balance (need {totalCost}).";
                return false;
            }

            if (!shopItem.isCosmeticSkin && inventory != null)
            {
                int neededSlots = shopItem.maxStack > 1
                    ? UnityEngine.Mathf.CeilToInt((float)quantity / shopItem.maxStack)
                    : quantity;

                if (inventory.FreeSlotCount < neededSlots)
                {
                    failureReason = $"Not enough Inventory capacity (need {neededSlots} free slot(s)).";
                    return false;
                }
            }

            return true;
        }

        public static bool ValidateSellItem(
            InventoryManager inventory,
            ItemInstance instance,
            ItemDefinition definition,
            int quantity,
            int unitSellPrice,
            out string failureReason)
        {
            failureReason = string.Empty;

            if (instance == null || definition == null)
            {
                failureReason = "Invalid item ownership reference.";
                return false;
            }
            if (inventory != null && inventory.IsInstanceEquipped(instance.instanceId))
            {
                failureReason = "Equipped equipment cannot be sold. Unequip it first.";
                return false;
            }
            if (instance.isLocked)
            {
                failureReason = "Locked items cannot be sold. Unlock the item first.";
                return false;
            }
            if (definition.category == ItemCategory.QuestItems)
            {
                failureReason = "Quest Items are non-sellable.";
                return false;
            }
            if (unitSellPrice <= 0)
            {
                failureReason = $"{definition.itemName} is non-sellable.";
                return false;
            }
            if (quantity < 1 || quantity > instance.quantity)
            {
                failureReason = $"Invalid sell quantity (1..{instance.quantity}).";
                return false;
            }

            return true;
        }
    }
}
