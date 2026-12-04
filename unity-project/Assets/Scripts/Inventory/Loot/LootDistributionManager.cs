using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Loot
{
    public enum LootDistributionMode
    {
        PersonalLoot,
        PartyLoot,
        RoundRobin,
        NeedGreed,
    }

    public enum NeedGreedChoice
    {
        Pass = 0,
        Greed = 1,
        Need = 2,
    }

    [DisallowMultipleComponent]
    public sealed class LootDistributionManager : MonoBehaviour
    {
        [SerializeField] private LootDistributionMode activeMode = LootDistributionMode.PersonalLoot;
        private int _roundRobinCursor;

        public LootDistributionMode ActiveMode => activeMode;

        public void SetLootDistributionMode(LootDistributionMode mode)
        {
            activeMode = mode;
        }

        public ulong ResolveDropRecipientClientId(IReadOnlyList<ulong> connectedClientIds, ulong killerClientId)
        {
            if (connectedClientIds == null || connectedClientIds.Count == 0) return killerClientId;
            if (activeMode == LootDistributionMode.PersonalLoot || activeMode == LootDistributionMode.PartyLoot)
            {
                return killerClientId;
            }
            if (activeMode == LootDistributionMode.RoundRobin)
            {
                ulong selected = connectedClientIds[_roundRobinCursor % connectedClientIds.Count];
                _roundRobinCursor++;
                return selected;
            }
            return killerClientId;
        }
    }
}
