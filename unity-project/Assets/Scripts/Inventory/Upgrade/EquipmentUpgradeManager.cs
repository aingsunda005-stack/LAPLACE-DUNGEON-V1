using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Upgrade
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUpgradeManager : MonoBehaviour
    {
        [SerializeField] private UpgradeConfig config;
        [SerializeField] private ItemTransactionHandler transactionHandler;
        [SerializeField] private Animator forgeAnimator;

        private readonly List<UpgradeResult> _history = new List<UpgradeResult>(32);

        public event Action<UpgradeResult> OnUpgradeCompleted;
        public IReadOnlyList<UpgradeResult> UpgradeHistory => _history;

        public void RequestUpgrade(string instanceId, bool useProtectionItem)
        {
            if (!InventoryManager.HasInstance || config == null) return;
            string txId = Guid.NewGuid().ToString("N");

            // In multiplayer, client requests server RPC; never trust client upgrade results.
            if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening && !NetworkManager.Singleton.IsServer)
            {
                var sync = FindObjectOfType<Synchronization.InventoryNetworkSync>();
                if (sync != null)
                {
                    sync.RequestUpgradeServerRpc(instanceId, useProtectionItem, txId);
                    return;
                }
            }

            ExecuteServerAuthoritativeUpgrade(instanceId, useProtectionItem, txId);
        }

        public UpgradeResult ExecuteServerAuthoritativeUpgrade(string instanceId, bool useProtectionItem, string txId)
        {
            if (transactionHandler != null && transactionHandler.HasProcessed(txId))
            {
                return null;
            }

            InventoryManager inv = InventoryManager.Instance;
            ItemInstance target = inv.FindInstance(instanceId, out _);
            if (target == null && EquipmentManager.HasInstance)
            {
                foreach (ItemInstance eq in EquipmentManager.Instance.EquippedItems.Values)
                {
                    if (eq != null && eq.instanceId == instanceId) { target = eq; break; }
                }
            }

            if (target == null) return null;
            ItemData data = inv.Catalog.GetById(target.itemId);
            if (data == null || !data.IsEquippable) return null;

            config.EvaluateStep(target, data, inv.Catalog.RarityTable, out int goldCost, out int matCost, out float chance, out int cap);
            if (target.upgradeLevel >= cap) return null;

            if (inv.Gold < goldCost || inv.CountItemQuantity(config.upgradeMaterialItemId) < matCost)
                return null;
            if (useProtectionItem && inv.CountItemQuantity(config.protectionItemId) < 1)
                return null;

            // Atomic validation succeeded: mark tx processed before mutating inventory
            transactionHandler?.MarkProcessed(txId);
            inv.ConsumeServerAuthorizedMaterials(config.upgradeMaterialItemId, matCost, goldCost);
            if (useProtectionItem)
            {
                inv.ConsumeServerAuthorizedMaterials(config.protectionItemId, 1, 0);
            }

            int from = target.upgradeLevel;
            bool ok = UnityEngine.Random.value <= chance;
            if (ok) target.upgradeLevel += 1;
            else if (!useProtectionItem && target.upgradeLevel > 5) target.upgradeLevel -= 1;

            UpgradeResult result = new UpgradeResult
            {
                transactionId = txId,
                instanceId = target.instanceId,
                itemName = data.itemName,
                fromLevel = from,
                toLevel = target.upgradeLevel,
                success = ok,
                protectionUsed = useProtectionItem,
                goldSpent = goldCost,
                materialsSpent = matCost,
                timestampUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                message = ok ? $"Upgraded to +{target.upgradeLevel}!" : "Upgrade failed."
            };

            _history.Insert(0, result);
            if (EquipmentManager.HasInstance) EquipmentManager.Instance.NotifyItemUpgraded(target);
            forgeAnimator?.SetTrigger(ok ? "UpgradeSuccess" : "UpgradeFail");
            OnUpgradeCompleted?.Invoke(result);
            return result;
        }
    }
}
