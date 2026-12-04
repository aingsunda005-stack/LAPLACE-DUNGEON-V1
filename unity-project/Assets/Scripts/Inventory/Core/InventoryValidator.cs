using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Inventory.Items;

namespace Laplace.Game.Inventory.Core
{
    public static class InventoryValidator
    {
        public static bool ValidateItemDefinition(ItemDefinition catalog, string itemId, out ItemData data)
        {
            data = catalog != null ? catalog.GetById(itemId) : null;
            return data != null;
        }

        public static bool HasUniqueInstanceIds(IReadOnlyList<InventorySlot> slots, IEnumerable<ItemInstance> equippedItems)
        {
            HashSet<string> seen = new HashSet<string>();
            for (int i = 0; i < slots.Count; i++)
            {
                ItemInstance inst = slots[i]?.item;
                if (inst == null) continue;
                if (string.IsNullOrEmpty(inst.instanceId) || !seen.Add(inst.instanceId))
                    return false;
            }
            if (equippedItems != null)
            {
                foreach (ItemInstance eq in equippedItems)
                {
                    if (eq == null) continue;
                    if (string.IsNullOrEmpty(eq.instanceId) || !seen.Add(eq.instanceId))
                        return false;
                }
            }
            return true;
        }

        public static bool ValidateCanEquip(
            ItemData itemData,
            CharacterClass activeClass,
            int characterLevel,
            int currentAccessoryCount,
            int maxAccessorySlots,
            bool slotAlreadyOccupied,
            out string failureReason)
        {
            failureReason = string.Empty;
            if (itemData == null || !itemData.IsEquippable)
            {
                failureReason = "Item is not equippable equipment.";
                return false;
            }
            if (characterLevel < itemData.requiredLevel)
            {
                failureReason = $"Requires Level {itemData.requiredLevel}.";
                return false;
            }

            if (itemData is WeaponData weapon && weapon.allowedClasses.Count > 0 && !weapon.allowedClasses.Contains(activeClass))
            {
                failureReason = $"{weapon.itemName} cannot be equipped by {activeClass}.";
                return false;
            }
            if (itemData is ArmorData armor && armor.allowedClasses.Count > 0 && !armor.allowedClasses.Contains(activeClass))
            {
                failureReason = $"{armor.itemName} cannot be equipped by {activeClass}.";
                return false;
            }
            if (itemData is AccessoryData && !slotAlreadyOccupied && currentAccessoryCount >= maxAccessorySlots)
            {
                failureReason = $"Maximum accessory slots ({maxAccessorySlots}) reached.";
                return false;
            }

            return true;
        }

        public static bool CanDiscard(ItemInstance inst, ItemData data, out string reason)
        {
            reason = string.Empty;
            if (inst == null || data == null)
            {
                reason = "Invalid item.";
                return false;
            }
            if (inst.isLocked)
            {
                reason = "Locked items cannot be discarded.";
                return false;
            }
            if (data.isQuestItem || data.category == ItemCategory.QuestItems)
            {
                reason = "Quest items cannot be discarded.";
                return false;
            }
            return true;
        }
    }
}
