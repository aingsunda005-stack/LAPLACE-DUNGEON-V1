using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;
using Laplace.Economy.Rewards;
using Laplace.Economy.Transactions;

namespace Laplace.Economy.Database
{
    public class LoadedEconomySnapshot
    {
        public long gold;
        public long diamond;
        public DailyProgressSnapshot dailyProgress = new DailyProgressSnapshot();
        public List<string> claimedTreasureKeys = new List<string>();
        public List<TransactionData> recentTransactions = new List<TransactionData>();
    }

    public class ServerPurchaseResult
    {
        public long newGoldBalance;
        public long newDiamondBalance;
        public long totalCost;
        public int remainingStock;
        public TransactionData transaction;
    }

    public class ServerSellResult
    {
        public long newGoldBalance;
        public long newDiamondBalance;
        public long goldEarned;
        public TransactionData transaction;
    }

    public class TreasureRewardOutcome
    {
        public long newGoldBalance;
        public long newDiamondBalance;
        public int goldEarned;
        public int diamondEarned;
        public List<(string itemId, int quantity)> grantedItems = new List<(string, int)>();
        public TransactionData transaction;
    }

    public class DailyClaimOutcome
    {
        public int claimedDay;
        public long newGoldBalance;
        public long newDiamondBalance;
        public DailyRewardEntry grantedEntry;
        public DailyProgressSnapshot updatedProgress;
        public TransactionData transaction;
    }

    public class QuestClaimOutcome
    {
        public long newGoldBalance;
        public long newDiamondBalance;
        public QuestRewardEntry questEntry;
        public TransactionData transaction;
    }

    public class EconomyDatabase : MonoBehaviour
    {
        [SerializeField] private EconomyRepository repository;

        public Task LoadEconomyStateAsync(
            string uid,
            string playerId,
            Action<LoadedEconomySnapshot> onSuccess,
            Action<string> onFailure)
        {
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository reference missing.");
                return Task.CompletedTask;
            }
            var snapshot = repository.LoadOrInitializeForUid(uid, playerId);
            onSuccess?.Invoke(snapshot);
            return Task.CompletedTask;
        }

        public Task ProcessServerPurchaseAsync(
            string uid,
            string shopItemId,
            int quantity,
            string txId,
            Action<ServerPurchaseResult> onSuccess,
            Action<string> onFailure)
        {
            // In production Android builds, invokes FirebaseFunctions.DefaultInstance
            // .GetHttpsCallable("processShopPurchaseServer") so server computes price & balances.
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository missing.");
                return Task.CompletedTask;
            }
            repository.ExecutePurchaseCallable(uid, shopItemId, quantity, txId, onSuccess, onFailure);
            return Task.CompletedTask;
        }

        public Task ProcessServerSellAsync(
            string uid,
            string instanceId,
            string itemId,
            int quantity,
            string txId,
            Action<ServerSellResult> onSuccess,
            Action<string> onFailure)
        {
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository missing.");
                return Task.CompletedTask;
            }
            repository.ExecuteSellCallable(uid, instanceId, itemId, quantity, txId, onSuccess, onFailure);
            return Task.CompletedTask;
        }

        public Task ClaimTreasureRewardAsync(
            string uid,
            string chestKey,
            TreasureChestTier tier,
            Action<TreasureRewardOutcome> onSuccess,
            Action<string> onFailure)
        {
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository missing.");
                return Task.CompletedTask;
            }
            repository.ExecuteTreasureClaimCallable(uid, chestKey, tier, onSuccess, onFailure);
            return Task.CompletedTask;
        }

        public Task ClaimDailyRewardAsync(
            string uid,
            Action<DailyClaimOutcome> onSuccess,
            Action<string> onFailure)
        {
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository missing.");
                return Task.CompletedTask;
            }
            repository.ExecuteDailyClaimCallable(uid, onSuccess, onFailure);
            return Task.CompletedTask;
        }

        public Task ClaimQuestRewardAsync(
            string uid,
            string questId,
            Action<QuestClaimOutcome> onSuccess,
            Action<string> onFailure)
        {
            if (repository == null)
            {
                onFailure?.Invoke("EconomyRepository missing.");
                return Task.CompletedTask;
            }
            repository.ExecuteQuestClaimCallable(uid, questId, onSuccess, onFailure);
            return Task.CompletedTask;
        }
    }
}
