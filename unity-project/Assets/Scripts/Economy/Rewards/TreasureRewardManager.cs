using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Rewards
{
    public class TreasureRewardManager : MonoBehaviour
    {
        [SerializeField] private RewardData treasureRewardData;
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        private readonly HashSet<string> claimedChestKeys = new HashSet<string>();

        public event Action<string, TreasureChestTier, TreasureRewardOutcome> OnTreasureClaimed;
        public event Action<string> OnTreasureClaimFailed;

        public void ApplyClaimedKeys(IEnumerable<string> keys)
        {
            claimedChestKeys.Clear();
            if (keys == null) return;
            foreach (string k in keys)
            {
                if (!string.IsNullOrEmpty(k)) claimedChestKeys.Add(k);
            }
        }

        public bool IsChestClaimed(string chestKey)
        {
            return !string.IsNullOrEmpty(chestKey) && claimedChestKeys.Contains(chestKey);
        }

        public async void ClaimTreasureChest(string chestKey, TreasureChestTier tier)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnTreasureClaimFailed?.Invoke("Account session required before claiming treasure.");
                return;
            }
            if (IsChestClaimed(chestKey))
            {
                OnTreasureClaimFailed?.Invoke($"Chest '{chestKey}' has already been opened.");
                return;
            }

            await economyDatabase.ClaimTreasureRewardAsync(
                economy.ActiveUid,
                chestKey,
                tier,
                onSuccess: (outcome) =>
                {
                    claimedChestKeys.Add(chestKey);
                    economy.Currencies.ApplyServerBalances(outcome.newGoldBalance, outcome.newDiamondBalance);
                    foreach (var drop in outcome.grantedItems)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(drop.itemId, drop.quantity, 0);
                    }
                    if (outcome.transaction != null)
                    {
                        transactionManager?.RecordCommittedTransaction(outcome.transaction);
                    }
                    OnTreasureClaimed?.Invoke(chestKey, tier, outcome);
                },
                onFailure: (err) => OnTreasureClaimFailed?.Invoke(err));
        }
    }
}
