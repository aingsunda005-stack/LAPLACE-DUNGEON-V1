using Laplace.Game.Inventory.Loot;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class LootNetworkSync : NetworkBehaviour
    {
        [ServerRpc(RequireOwnership = false)]
        public void RequestClaimLootServerRpc(string dropId, ServerRpcParams rpcParams = default)
        {
            var lootMgr = FindObjectOfType<LootManager>();
            if (lootMgr == null) return;
            if (lootMgr.TryClaimDropServer(dropId, rpcParams.Receive.SenderClientId))
            {
                NotifyDropClaimedClientRpc(dropId, rpcParams.Receive.SenderClientId);
            }
        }

        [ClientRpc]
        private void NotifyDropClaimedClientRpc(string dropId, ulong claimantClientId)
        {
            Debug.Log($"[LootSync] Drop {dropId} claimed by client {claimantClientId}.");
        }
    }
}
