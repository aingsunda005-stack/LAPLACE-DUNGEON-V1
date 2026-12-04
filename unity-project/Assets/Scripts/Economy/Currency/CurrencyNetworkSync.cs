using Unity.Netcode;
using UnityEngine;
using Laplace.Economy.Database;

namespace Laplace.Economy.Currency
{
    public class CurrencyNetworkSync : NetworkBehaviour
    {
        [SerializeField] private CurrencyManager currencyManager;
        [SerializeField] private EconomyRepository repository;

        private readonly NetworkVariable<long> syncedGold = new NetworkVariable<long>(
            0, NetworkVariableReadPermission.Owner, NetworkVariableWritePermission.Server);
        private readonly NetworkVariable<long> syncedDiamond = new NetworkVariable<long>(
            0, NetworkVariableReadPermission.Owner, NetworkVariableWritePermission.Server);

        public override void OnNetworkSpawn()
        {
            if (IsOwner)
            {
                syncedGold.OnValueChanged += HandleSyncedChanged;
                syncedDiamond.OnValueChanged += HandleSyncedChanged;
                RequestServerSyncRpc();
            }
        }

        public override void OnNetworkDespawn()
        {
            if (IsOwner)
            {
                syncedGold.OnValueChanged -= HandleSyncedChanged;
                syncedDiamond.OnValueChanged -= HandleSyncedChanged;
            }
        }

        private void HandleSyncedChanged(long previous, long current)
        {
            currencyManager?.ApplyServerBalances(syncedGold.Value, syncedDiamond.Value);
        }

        [Rpc(SendTo.Server)]
        public void RequestServerSyncRpc()
        {
            if (!IsServer) return;
            if (repository != null)
            {
                long gold = repository.GetAuthoritativeGold(OwnerClientId);
                long diamond = repository.GetAuthoritativeDiamond(OwnerClientId);
                syncedGold.Value = gold;
                syncedDiamond.Value = diamond;
            }
        }

        public void PushAuthoritativeServerBalances(long gold, long diamond)
        {
            if (!IsServer) return;
            syncedGold.Value = gold;
            syncedDiamond.Value = diamond;
        }
    }
}
