using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class ItemDetailUI : MonoBehaviour
    {
        [SerializeField] private TMP_Text titleText;
        [SerializeField] private TMP_Text rarityText;
        [SerializeField] private TMP_Text descriptionText;
        [SerializeField] private TMP_Text comparisonText;
        [SerializeField] private Image iconImage;

        private ItemInstance _currentItem;
        private ItemData _currentData;

        public void BindItem(ItemInstance item, ItemData data)
        {
            _currentItem = item;
            _currentData = data;
            if (item == null || data == null) return;

            if (titleText != null) titleText.text = item.upgradeLevel > 0 ? $"{data.itemName} +{item.upgradeLevel}" : data.itemName;
            if (rarityText != null) rarityText.text = $"{data.rarity} · Req Lv.{data.requiredLevel}";
            if (descriptionText != null) descriptionText.text = data.description;
            if (iconImage != null) iconImage.sprite = data.icon;

            if (comparisonText != null && data.IsEquippable && EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance equipped = EquipmentManager.Instance.GetEquipped(data.EquipSlot);
                ItemStatBlock candStats = ItemStatCalculator.ComputeScaledStats(item, data, InventoryManager.Instance.Catalog.RarityTable);
                ItemStatBlock eqStats = equipped != null
                    ? ItemStatCalculator.ComputeScaledStats(equipped, InventoryManager.Instance.Catalog.GetById(equipped.itemId), InventoryManager.Instance.Catalog.RarityTable)
                    : default;
                float atkDiff = candStats.attack - eqStats.attack;
                float defDiff = candStats.defense - eqStats.defense;
                float hpDiff = candStats.hp - eqStats.hp;
                comparisonText.text = $"Compare vs Equipped: ATK {atkDiff:+0;-0;0} · DEF {defDiff:+0;-0;0} · HP {hpDiff:+0;-0;0}";
            }
        }

        public void OnClickEquipOrUse()
        {
            if (_currentItem == null || _currentData == null) return;
            if (_currentData.IsEquippable) EquipmentManager.Instance.TryEquipFromInventory(_currentItem.instanceId);
            else InventoryManager.Instance.UseConsumable(_currentItem.instanceId);
        }

        public void OnClickToggleLock() => InventoryManager.Instance?.ToggleLock(_currentItem?.instanceId);
        public void OnClickToggleFavorite() => InventoryManager.Instance?.ToggleFavorite(_currentItem?.instanceId);
        public void OnClickDiscard() => InventoryManager.Instance?.DiscardItem(_currentItem?.instanceId);
    }
}
