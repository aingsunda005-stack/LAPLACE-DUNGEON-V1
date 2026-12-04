using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Multiplayer.Room;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Loot
{
    [Serializable]
    public struct ServerLootDropRecord
    {
        public string dropId;
        public string itemId;
        public int quantity;
        public int goldReward;
        public ulong assignedClientId;
        public bool claimed;
    }

    [DisallowMultipleComponent]
    public sealed class LootManager : MonoBehaviour
    {
        [SerializeField] private LootDistributionManager distributionManager;

        private readonly Dictionary<string, ServerLootDropRecord> _activeDrops = new Dictionary<string, ServerLootDropRecord>();

        public event Action<List<ServerLootDropRecord>> OnLootGenerated;
        public event Action<ServerLootDropRecord> OnLootClaimed;

        public List<ServerLootDropRecord> RollServerDrops(LootTableData table, DungeonDifficulty difficulty, IReadOnlyList<ulong> partyClientIds, ulong killerClientId)
        {
            List<ServerLootDropRecord> rolled = new List<ServerLootDropRecord>();
            if (table == null) return rolled;
            if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening && !NetworkManager.Singleton.IsServer)
            {
                return rolled; // Server authoritative only
            }

            float diffBonus = difficulty == DungeonDifficulty.Nightmare ? 0.18f : difficulty == DungeonDifficulty.Hard ? 0.08f : 0f;
            int gold = UnityEngine.Random.Range(table.minGoldDrop, Mathf.Max(table.minGoldDrop, table.maxGoldDrop) + 1);

            for (int i = 0; i < table.entries.Count; i++)
            {
                InventoryLootEntry entry = table.entries[i];
                if ((int)difficulty < (int)entry.minDifficulty) continue;
                if (UnityEngine.Random.value > Mathf.Clamp01(entry.dropChance + diffBonus)) continue;

                int qty = UnityEngine.Random.Range(entry.minQuantity, Mathf.Max(entry.minQuantity, entry.maxQuantity) + 1);
                ulong recipient = distributionManager != null
                    ? distributionManager.ResolveDropRecipientClientId(partyClientIds, killerClientId)
                    : killerClientId;

                ServerLootDropRecord rec = new ServerLootDropRecord
                {
                    dropId = Guid.NewGuid().ToString("N"),
                    itemId = entry.itemId,
                    quantity = qty,
                    goldReward = i == 0 ? gold : 0,
                    assignedClientId = recipient,
                    claimed = false,
                };
                _activeDrops[rec.dropId] = rec;
                rolled.Add(rec);
            }

            OnLootGenerated?.Invoke(rolled);
            return rolled;
        }

        public bool TryClaimDropServer(string dropId, ulong claimingClientId)
        {
            if (!_activeDrops.TryGetValue(dropId, out ServerLootDropRecord rec) || rec.claimed) return false;
            if (rec.assignedClientId != 0 && rec.assignedClientId != claimingClientId) return false;

            if (!InventoryManager.HasInstance) return false;
            if (!InventoryManager.Instance.TryAddServerValidatedItem(rec.itemId, rec.quantity, 0)) return false;
            if (rec.goldReward > 0) InventoryManager.Instance.AddServerValidatedGold(rec.goldReward);

            rec.claimed = true;
            _activeDrops[dropId] = rec;
            OnLootClaimed?.Invoke(rec);
            return true;
        }
    }
}
