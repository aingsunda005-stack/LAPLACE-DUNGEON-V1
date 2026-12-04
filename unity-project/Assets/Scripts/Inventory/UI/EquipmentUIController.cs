using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using TMPro;
using UnityEngine;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUIController : MonoBehaviour
    {
        [SerializeField] private TMP_Text totalStatsSummaryText;

        private void OnEnable()
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.OnEquipmentChanged += HandleEquipmentChanged;
            }
            RefreshStatsReadout();
        }

        private void OnDisable()
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.OnEquipmentChanged -= HandleEquipmentChanged;
            }
        }

        private void HandleEquipmentChanged(EquipmentSlotType slot, ItemInstance item) => RefreshStatsReadout();

        public void OnClickUnequipSlot(int slotEnumIndex)
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.TryUnequipToInventory((EquipmentSlotType)slotEnumIndex);
            }
        }

        public void RefreshStatsReadout()
        {
            if (!EquipmentManager.HasInstance || !InventoryManager.HasInstance || totalStatsSummaryText == null) return;
            ItemStatBlock sum = ItemStatCalculator.ComputeTotalEquippedStats(
                EquipmentManager.Instance.EquippedItems.Values,
                InventoryManager.Instance.Catalog);
            totalStatsSummaryText.text = $"ATK +{sum.attack:0} | DEF +{sum.defense:0} | HP +{sum.hp:0} | CRIT +{sum.criticalChance:0.0}% | BOSS +{sum.bossDamageBonus:0}%";
        }
    }
}
