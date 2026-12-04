using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Rewards
{
    public class DailyRewardManager : MonoBehaviour
    {
        [SerializeField] private RewardData dailyRewardConfig;
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        public DailyProgressSnapshot CurrentProgress { get; private set; } = new DailyProgressSnapshot();

        public event Action<DailyProgressSnapshot> OnDailyProgressUpdated;
        public event Action<int, DailyRewardEntry> OnDailyRewardClaimed;
        public event Action<string> OnDailyClaimRejected;

        public void ApplyLoadedProgress(DailyProgressSnapshot progress)
        {
            CurrentProgress = progress ?? new DailyProgressSnapshot();
            OnDailyProgressUpdated?.Invoke(CurrentProgress);
        }

        public bool CanClaimTodayUtc(DateTime utcNow)
        {
            string todayKey = utcNow.ToString("yyyy-MM-dd");
            return CurrentProgress.lastClaimUtcDay != todayKey;
        }

        public TimeSpan GetTimeUntilNextUtcReset(DateTime utcNow)
        {
            DateTime nextMidnight = utcNow.Date.AddDays(1);
            return nextMidnight - utcNow;
        }

        public async void RequestClaimDailyReward()
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnDailyClaimRejected?.Invoke("Sign in before claiming Daily Rewards.");
                return;
            }

            await economyDatabase.ClaimDailyRewardAsync(
                economy.ActiveUid,
                onSuccess: (result) =>
                {
                    CurrentProgress = result.updatedProgress;
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    if (!string.IsNullOrEmpty(result.grantedEntry.itemId) && result.grantedEntry.itemQuantity > 0)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(
                            result.grantedEntry.itemId, result.grantedEntry.itemQuantity, 0);
                    }
                    if (result.transaction != null)
                    {
                        transactionManager?.RecordCommittedTransaction(result.transaction);
                    }
                    OnDailyProgressUpdated?.Invoke(CurrentProgress);
                    OnDailyRewardClaimed?.Invoke(result.claimedDay, result.grantedEntry);
                },
                onFailure: (err) => OnDailyClaimRejected?.Invoke(err));
        }
    }
}
