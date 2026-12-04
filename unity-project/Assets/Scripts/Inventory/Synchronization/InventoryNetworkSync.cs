using Laplace.Game.Inventory.Upgrade;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class InventoryNetworkSync : NetworkBehaviour
    {
        [ServerRpc(RequireOwnership = true)]
        public void RequestUpgradeServerRpc(string instanceId, bool useProtection, string txId)
        {
            var mgr = FindObjectOfType<EquipmentUpgradeManager>();
            UpgradeResult res = mgr != null ? mgr.ExecuteServerAuthoritativeUpgrade(instanceId, useProtection, txId) : null;
            if (res != null)
            {
                NotifyUpgradeResultClientRpc(res.instanceId, res.toLevel, res.success, res.message);
            }
        }

        [ClientRpc]
        private void NotifyUpgradeResultClientRpc(string instanceId, int finalLevel, bool success, string message)
        {
            Debug.Log($"[InventorySync] Server Upgrade {(success ? "OK" : "FAIL")}: {instanceId} -> +{finalLevel} ({message})");
        }
    }
}
