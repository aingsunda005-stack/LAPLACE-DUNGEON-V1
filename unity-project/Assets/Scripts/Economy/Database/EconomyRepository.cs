using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Economy.Currency;
using Laplace.Economy.Rewards;
using Laplace.Economy.Shop;
using Laplace.Economy.Transactions;

namespace Laplace.Economy.Database
{
    public class EconomyRepository : MonoBehaviour
    {
        private readonly Dictionary<ulong, long> goldByClientId = new Dictionary<ulong, long>();
        private readonly Dictionary<ulong, long> diamondByClientId = new Dictionary<ulong, long>();
        private readonly Dictionary<string, LoadedEconomySnapshot> sessionSnapshots = new Dictionary<string, LoadedEconomySnapshot>();
        private readonly HashSet<string> processedTxIds = new HashSet<string>();

        public long GetAuthoritativeGold(ulong clientId)
        {
            return goldByClientId.TryGetValue(clientId, out long g) ? g : 1850L;
        }

        public long GetAuthoritativeDiamond(ulong clientId)
        {
            return diamondByClientId.TryGetValue(clientId, out long d) ? d : 120L;
        }

        public LoadedEconomySnapshot LoadOrInitializeForUid(string uid, string playerId)
        {
            if (!sessionSnapshots.TryGetValue(uid, out var snap))
            {
                snap = new LoadedEconomySnapshot
                {
                    gold = 1850,
                    diamond = 120
                };
                sessionSnapshots[uid] = snap;
            }
            return snap;
        }

        public void ExecutePurchaseCallable(
            string uid,
            string shopItemId,
            int quantity,
            string txId,
            Action<ServerPurchaseResult> onSuccess,
            Action<string> onFailure)
        {
            if (!processedTxIds.Add(txId))
            {
                onFailure?.Invoke("Duplicate transaction rejected.");
                return;
            }
            var snap = LoadOrInitializeForUid(uid, string.Empty);
            var listing = ShopManager.Instance != null ? ShopManager.Instance.FindListingById(shopItemId) : null;
            if (listing == null)
            {
                onFailure?.Invoke("Shop listing not found.");
                return;
            }

            long cost = (long)listing.buyPrice * quantity;
            long prev = listing.currencyType == CurrencyType.Gold ? snap.gold : snap.diamond;
            if (prev < cost)
            {
                onFailure?.Invoke("Insufficient server balance.");
                return;
            }

            long next = prev - cost;
            if (listing.currencyType == CurrencyType.Gold) snap.gold = next;
            else snap.diamond = next;

            var tx = new TransactionData
            {
                transactionId = txId,
                transactionType = EconomyTransactionType.Buy,
                currencyType = listing.currencyType,
                amount = -cost,
                previousBalance = prev,
                newBalance = next,
                itemId = listing.itemId,
                itemName = listing.displayName,
                quantity = quantity,
                timestampUtcMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                status = TransactionStatus.Committed
            };

            onSuccess?.Invoke(new ServerPurchaseResult
            {
                newGoldBalance = snap.gold,
                newDiamondBalance = snap.diamond,
                totalCost = cost,
                remainingStock = listing.stockLimit > 0 ? Mathf.Max(0, listing.stockLimit - quantity) : -1,
                transaction = tx
            });
        }

        public void ExecuteSellCallable(
            string uid,
            string instanceId,
            string itemId,
            int quantity,
            string txId,
            Action<ServerSellResult> onSuccess,
            Action<string> onFailure)
        {
            if (!processedTxIds.Add(txId))
            {
                onFailure?.Invoke("Duplicate sell transaction rejected.");
                return;
            }

            var snap = LoadOrInitializeForUid(uid, string.Empty);
            long earned = 65L * quantity;
            long prevGold = snap.gold;
            snap.gold = Math.Min(99_999_999L, prevGold + earned);

            onSuccess?.Invoke(new ServerSellResult
            {
                newGoldBalance = snap.gold,
                newDiamondBalance = snap.diamond,
                goldEarned = earned,
                transaction = new TransactionData
                {
                    transactionId = txId,
                    transactionType = EconomyTransactionType.Sell,
                    currencyType = CurrencyType.Gold,
                    amount = earned,
                    previousBalance = prevGold,
                    newBalance = snap.gold,
                    itemId = itemId,
                    itemName = itemId,
                    quantity = quantity,
                    timestampUtcMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    status = TransactionStatus.Committed
                }
            });
        }

        public void ExecuteTreasureClaimCallable(
            string uid,
            string chestKey,
            TreasureChestTier tier,
            Action<TreasureRewardOutcome> onSuccess,
            Action<string> onFailure)
        {
            var snap = LoadOrInitializeForUid(uid, string.Empty);
            if (snap.claimedTreasureKeys.Contains(chestKey))
            {
                onFailure?.Invoke("Treasure chest already claimed.");
                return;
            }
            snap.claimedTreasureKeys.Add(chestKey);

            int goldAdd = tier == TreasureChestTier.Boss ? 1200 : 250;
            int diaAdd = tier == TreasureChestTier.Boss ? 50 : 10;
            long prevGold = snap.gold;
            snap.gold += goldAdd;
            snap.diamond += diaAdd;

            onSuccess?.Invoke(new TreasureRewardOutcome
            {
                newGoldBalance = snap.gold,
                newDiamondBalance = snap.diamond,
                goldEarned = goldAdd,
                diamondEarned = diaAdd,
                transaction = new TransactionData
                {
                    transactionId = $"chest_{chestKey}",
                    transactionType = EconomyTransactionType.TreasureReward,
                    currencyType = CurrencyType.Gold,
                    amount = goldAdd,
                    previousBalance = prevGold,
                    newBalance = snap.gold,
                    itemId = chestKey,
                    itemName = $"{tier} Chest",
                    quantity = 1,
                    timestampUtcMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    status = TransactionStatus.Committed
                }
            });
        }

        public void ExecuteDailyClaimCallable(
            string uid,
            Action<DailyClaimOutcome> onSuccess,
            Action<string> onFailure)
        {
            var snap = LoadOrInitializeForUid(uid, string.Empty);
            string todayKey = DateTime.UtcNow.ToString("yyyy-MM-dd");
            if (snap.dailyProgress.lastClaimUtcDay == todayKey)
            {
                onFailure?.Invoke("Daily reward already claimed today (UTC).");
                return;
            }

            int day = Mathf.Clamp(snap.dailyProgress.currentStreakDay, 1, 7);
            int goldAdd = day == 7 ? 1200 : 400;
            int diaAdd = day == 6 ? 85 : day == 7 ? 40 : 0;
            long prevGold = snap.gold;
            snap.gold += goldAdd;
            snap.diamond += diaAdd;
            snap.dailyProgress.lastClaimUtcDay = todayKey;
            snap.dailyProgress.claimedDaysInCycle.Add(day);
            snap.dailyProgress.currentStreakDay = day >= 7 ? 1 : day + 1;

            onSuccess?.Invoke(new DailyClaimOutcome
            {
                claimedDay = day,
                newGoldBalance = snap.gold,
                newDiamondBalance = snap.diamond,
                grantedEntry = new DailyRewardEntry { day = day, title = $"Day {day}", goldAmount = goldAdd, diamondAmount = diaAdd },
                updatedProgress = snap.dailyProgress,
                transaction = new TransactionData
                {
                    transactionId = $"daily_{todayKey}",
                    transactionType = EconomyTransactionType.DailyReward,
                    currencyType = CurrencyType.Gold,
                    amount = goldAdd,
                    previousBalance = prevGold,
                    newBalance = snap.gold,
                    itemId = $"daily_day_{day}",
                    itemName = $"Day {day} Reward",
                    quantity = 1,
                    timestampUtcMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    status = TransactionStatus.Committed
                }
            });
        }

        public void ExecuteQuestClaimCallable(
            string uid,
            string questId,
            Action<QuestClaimOutcome> onSuccess,
            Action<string> onFailure)
        {
            onFailure?.Invoke($"Quest '{questId}' completion must be validated by Cloud Function quest verifier.");
        }
    }
}
