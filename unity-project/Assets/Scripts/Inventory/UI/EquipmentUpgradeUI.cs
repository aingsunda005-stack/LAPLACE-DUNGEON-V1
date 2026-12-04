using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Upgrade;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUpgradeUI : MonoBehaviour
    {
        [SerializeField] private EquipmentUpgradeManager upgradeManager;
        [SerializeField] private UpgradeConfig upgradeConfig;
        [SerializeField] private TMP_Text costPreviewText;
        [SerializeField] private TMP_Text successRateText;
        [SerializeField] private Toggle protectionToggle;

        private string _selectedInstanceId;

        public void SelectTargetItem(ItemInstance inst)
        {
            if (inst == null || !InventoryManager.HasInstance || upgradeConfig == null) return;
            _selectedInstanceId = inst.instanceId;
            ItemData data = InventoryManager.Instance.Catalog.GetById(inst.itemId);
            if (data == null || !data.IsEquippable) return;

            upgradeConfig.EvaluateStep(inst, data, InventoryManager.Instance.Catalog.RarityTable, out int goldCost, out int matCost, out float chance, out int cap);
            if (costPreviewText != null) costPreviewText.text = $"Cost: {goldCost} G + {matCost} Stones (Cap +{cap})";
            if (successRateText != null) successRateText.text = $"Success Chance: {Mathf.RoundToInt(chance * 100f)}%";
        }

        public void OnClickConfirmUpgrade()
        {
            if (string.IsNullOrEmpty(_selectedInstanceId) || upgradeManager == null) return;
            bool protect = protectionToggle != null && protectionToggle.isOn;
            upgradeManager.RequestUpgrade(_selectedInstanceId, protect);
        }
    }
}
