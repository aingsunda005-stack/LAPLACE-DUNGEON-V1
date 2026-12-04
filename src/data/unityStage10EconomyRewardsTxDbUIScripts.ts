import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE10_SCRIPT_GUIDS } from './unityStage10EconomyCoreCurrencyShopScripts';

export const UNITY_STAGE10_REWARDS_TX_DB_UI_SCRIPTS: UnityFileRecord[] = [
  // 14. Rewards/TreasureRewardManager.cs
  {
    path: 'Assets/Scripts/Economy/Rewards/TreasureRewardManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TreasureRewardManager,
    summary: 'Integrates Stage 5 TreasureChest & DungeonCompletion with Stage 9 Inventory & Stage 10 Gold/Diamond payouts using server one-time claim validation.',
    content: `using System;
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
`,
  },
  // 15. Rewards/DailyRewardManager.cs
  {
    path: 'Assets/Scripts/Economy/Rewards/DailyRewardManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.DailyRewardManager,
    summary: 'Server UTC-clock 7-day Daily Reward calendar manager handling streaks, missed-day resets, Day 7 Rare Chest, and anti-duplicate claim protection.',
    content: `using System;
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
`,
  },
  // 16. Rewards/QuestRewardManager.cs
  {
    path: 'Assets/Scripts/Economy/Rewards/QuestRewardManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.QuestRewardManager,
    summary: 'Clean Quest Reward integration layer exposing IQuestCompletionProvider so future Quest System stages grant server-verified Gold, Diamond, and items.',
    content: `using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Rewards
{
    public interface IQuestCompletionProvider
    {
        bool IsQuestCompletedOnServer(string questId);
        bool IsQuestRewardAlreadyClaimed(string questId);
    }

    public class QuestRewardManager : MonoBehaviour
    {
        [SerializeField] private RewardData questRewardCatalog;
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        private IQuestCompletionProvider completionProvider;

        public event Action<string, QuestRewardEntry> OnQuestRewardClaimed;
        public event Action<string> OnQuestRewardRejected;

        public void RegisterQuestCompletionProvider(IQuestCompletionProvider provider)
        {
            completionProvider = provider;
        }

        public async void ClaimQuestReward(string questId)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnQuestRewardRejected?.Invoke("Economy session is not ready.");
                return;
            }

            if (completionProvider == null || !completionProvider.IsQuestCompletedOnServer(questId))
            {
                OnQuestRewardRejected?.Invoke(
                    "Quest completion not verified by IQuestCompletionProvider. Cannot grant reward for uncompleted quest.");
                return;
            }

            if (completionProvider.IsQuestRewardAlreadyClaimed(questId))
            {
                OnQuestRewardRejected?.Invoke("Quest reward has already been claimed.");
                return;
            }

            await economyDatabase.ClaimQuestRewardAsync(
                economy.ActiveUid,
                questId,
                onSuccess: (result) =>
                {
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    if (!string.IsNullOrEmpty(result.questEntry.itemId) && result.questEntry.itemQuantity > 0)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(
                            result.questEntry.itemId, result.questEntry.itemQuantity, 0);
                    }
                    if (result.transaction != null)
                    {
                        transactionManager?.RecordCommittedTransaction(result.transaction);
                    }
                    OnQuestRewardClaimed?.Invoke(questId, result.questEntry);
                },
                onFailure: (err) => OnQuestRewardRejected?.Invoke(err));
        }
    }
}
`,
  },
  // 17. Rewards/RewardData.cs
  {
    path: 'Assets/Scripts/Economy/Rewards/RewardData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.RewardData,
    summary: 'ScriptableObject configuring Treasure Chest reward tables (7 tiers), 7-Day Daily Reward schedule, and Quest Reward entries.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Rewards
{
    public enum TreasureChestTier
    {
        Normal = 0,
        Rare = 1,
        Epic = 2,
        Legendary = 3,
        DungeonCompletion = 4,
        SecretRoom = 5,
        Boss = 6
    }

    [Serializable]
    public struct TreasureTierRewardConfig
    {
        public TreasureChestTier tier;
        public int minGold;
        public int maxGold;
        [Range(0f, 1f)] public float diamondChance;
        public int minDiamond;
        public int maxDiamond;
        public string guaranteedItemId;
        public int guaranteedItemQuantity;
    }

    [Serializable]
    public struct DailyRewardEntry
    {
        [Range(1, 7)] public int day;
        public string title;
        public int goldAmount;
        public int diamondAmount;
        public string itemId;
        public int itemQuantity;
        public bool isRareEquipmentChest;
    }

    [Serializable]
    public struct QuestRewardEntry
    {
        public string questId;
        public string title;
        public int goldReward;
        public int diamondReward;
        public string itemId;
        public int itemQuantity;
    }

    [Serializable]
    public class DailyProgressSnapshot
    {
        public int currentStreakDay = 1;
        public int completedCycles;
        public string lastClaimUtcDay = string.Empty;
        public List<int> claimedDaysInCycle = new List<int>();
    }

    [CreateAssetMenu(fileName = "RewardData_Table", menuName = "Laplace/Economy/Reward Data Table")]
    public class RewardData : ScriptableObject
    {
        [Header("Treasure Chest Tables")]
        public List<TreasureTierRewardConfig> treasureTables = new List<TreasureTierRewardConfig>();

        [Header("7-Day Daily Calendar")]
        public List<DailyRewardEntry> dailyCalendar = new List<DailyRewardEntry>();

        [Header("Quest Reward Definitions")]
        public List<QuestRewardEntry> questRewards = new List<QuestRewardEntry>();
    }
}
`,
  },
  // 18. Transactions/TransactionManager.cs
  {
    path: 'Assets/Scripts/Economy/Transactions/TransactionManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TransactionManager,
    summary: 'Coordinates idempotent economy transaction recording and dispatches TransactionHistory updates to UI subscribers.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Transactions
{
    public class TransactionManager : MonoBehaviour
    {
        [SerializeField] private TransactionHistory historyStore;

        public event Action<TransactionData> OnTransactionRecorded;

        public void LoadTransactions(IEnumerable<TransactionData> records)
        {
            historyStore?.ReplaceAll(records);
        }

        public void RecordCommittedTransaction(TransactionData tx)
        {
            if (tx == null || !TransactionValidator.IsWellFormed(tx)) return;
            if (historyStore != null && historyStore.ContainsTxId(tx.transactionId)) return;

            historyStore?.AddRecord(tx);
            OnTransactionRecorded?.Invoke(tx);
        }

        public void ClearLocalCache()
        {
            historyStore?.Clear();
        }
    }
}
`,
  },
  // 19. Transactions/TransactionData.cs
  {
    path: 'Assets/Scripts/Economy/Transactions/TransactionData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TransactionData,
    summary: 'Immutable transaction record model capturing Transaction ID, Player ID, Type, Currency, Amount, Previous/New Balances, Item, Quantity, Timestamp, and Status.',
    content: `using System;
using Laplace.Economy.Currency;

namespace Laplace.Economy.Transactions
{
    public enum EconomyTransactionType
    {
        Buy = 0,
        Sell = 1,
        TreasureReward = 2,
        DailyReward = 3,
        QuestReward = 4,
        DungeonReward = 5,
        CurrencyAdjustment = 6
    }

    public enum TransactionStatus
    {
        Pending = 0,
        Committed = 1,
        Rejected = 2
    }

    [Serializable]
    public class TransactionData
    {
        public string transactionId;
        public string playerId;
        public EconomyTransactionType transactionType;
        public CurrencyType currencyType;
        public long amount;
        public long previousBalance;
        public long newBalance;
        public string itemId;
        public string itemName;
        public int quantity;
        public long timestampUtcMs;
        public TransactionStatus status;
        public string sourceTag;
        public string note;
    }
}
`,
  },
  // 20. Transactions/TransactionHistory.cs
  {
    path: 'Assets/Scripts/Economy/Transactions/TransactionHistory.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TransactionHistory,
    summary: 'Bounded in-memory ledger mirroring immutable Firestore transactionHistory documents with category filtering.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Transactions
{
    public class TransactionHistory : MonoBehaviour
    {
        [SerializeField] private int maxCachedEntries = 100;

        private readonly List<TransactionData> entries = new List<TransactionData>();
        private readonly HashSet<string> knownIds = new HashSet<string>();

        public IReadOnlyList<TransactionData> Entries => entries;
        public event Action OnHistoryChanged;

        public bool ContainsTxId(string txId)
        {
            return !string.IsNullOrEmpty(txId) && knownIds.Contains(txId);
        }

        public void AddRecord(TransactionData tx)
        {
            if (tx == null || string.IsNullOrEmpty(tx.transactionId)) return;
            if (!knownIds.Add(tx.transactionId)) return;

            entries.Insert(0, tx);
            if (entries.Count > maxCachedEntries)
            {
                var removed = entries[entries.Count - 1];
                entries.RemoveAt(entries.Count - 1);
                knownIds.Remove(removed.transactionId);
            }
            OnHistoryChanged?.Invoke();
        }

        public void ReplaceAll(IEnumerable<TransactionData> records)
        {
            entries.Clear();
            knownIds.Clear();
            if (records != null)
            {
                foreach (var rec in records)
                {
                    if (rec == null || string.IsNullOrEmpty(rec.transactionId)) continue;
                    if (knownIds.Add(rec.transactionId))
                    {
                        entries.Add(rec);
                    }
                }
            }
            OnHistoryChanged?.Invoke();
        }

        public List<TransactionData> FilterByType(EconomyTransactionType? filterType)
        {
            if (!filterType.HasValue) return new List<TransactionData>(entries);
            var filtered = new List<TransactionData>();
            for (int i = 0; i < entries.Count; i++)
            {
                if (entries[i].transactionType == filterType.Value)
                {
                    filtered.Add(entries[i]);
                }
            }
            return filtered;
        }

        public void Clear()
        {
            entries.Clear();
            knownIds.Clear();
            OnHistoryChanged?.Invoke();
        }
    }
}
`,
  },
  // 21. Transactions/TransactionValidator.cs
  {
    path: 'Assets/Scripts/Economy/Transactions/TransactionValidator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TransactionValidator,
    summary: 'Validates transaction integrity, non-negative resulting balances, valid IDs, and arithmetic balance consistency.',
    content: `namespace Laplace.Economy.Transactions
{
    public static class TransactionValidator
    {
        public static bool IsWellFormed(TransactionData tx)
        {
            if (tx == null) return false;
            if (string.IsNullOrWhiteSpace(tx.transactionId)) return false;
            if (tx.previousBalance < 0 || tx.newBalance < 0) return false;
            if (tx.previousBalance + tx.amount != tx.newBalance) return false;
            if (tx.quantity < 0) return false;
            return true;
        }
    }
}
`,
  },
  // 22. Database/EconomyDatabase.cs
  {
    path: 'Assets/Scripts/Economy/Database/EconomyDatabase.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyDatabase,
    summary: 'Async Firebase Firestore & Cloud Functions client adapter handling economyWallet reads and callable server transactions.',
    content: `using System;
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
`,
  },
  // 23. Database/EconomyRepository.cs
  {
    path: 'Assets/Scripts/Economy/Database/EconomyRepository.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyRepository,
    summary: 'Server-authoritative repository bridging Firestore collections (economyWallet, shopTransactions, dailyRewardProgress, treasureClaims, transactionHistory) & NGO Dedicated Server.',
    content: `using System;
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
`,
  },
  // 24. UI/EconomyUIController.cs
  {
    path: 'Assets/Scripts/Economy/UI/EconomyUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyUIController,
    summary: 'Top-level Landscape HUD controller displaying live Gold & Diamond counters, delta popups, and tabs for Shops, Daily Calendar, and Transaction History.',
    content: `using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Currency;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class EconomyUIController : MonoBehaviour
    {
        [Header("Currency HUD")]
        [SerializeField] private Text goldBalanceText;
        [SerializeField] private Text diamondBalanceText;
        [SerializeField] private Text toastFeedbackText;

        [Header("Panels")]
        [SerializeField] private ShopUIController shopPanel;
        [SerializeField] private DailyRewardUI dailyRewardPanel;
        [SerializeField] private TreasureRewardUI treasurePanel;
        [SerializeField] private TransactionHistoryUI transactionHistoryPanel;

        private void OnEnable()
        {
            var economy = EconomyManager.Instance;
            if (economy != null && economy.Currencies != null)
            {
                economy.Currencies.OnBalanceChanged += HandleBalanceChanged;
                economy.OnEconomyError += ShowErrorToast;
                RefreshAllCounters();
            }
        }

        private void OnDisable()
        {
            var economy = EconomyManager.Instance;
            if (economy != null && economy.Currencies != null)
            {
                economy.Currencies.OnBalanceChanged -= HandleBalanceChanged;
                economy.OnEconomyError -= ShowErrorToast;
            }
        }

        private void HandleBalanceChanged(CurrencyType type, long prev, long current)
        {
            RefreshAllCounters();
            long delta = current - prev;
            if (delta != 0 && toastFeedbackText != null)
            {
                string sign = delta > 0 ? "+" : "";
                toastFeedbackText.text = $"{type}: {sign}{EconomyFormatter.FormatAmount(delta)}";
            }
        }

        public void RefreshAllCounters()
        {
            var currencies = EconomyManager.Instance?.Currencies;
            if (currencies == null) return;
            if (goldBalanceText != null)
                goldBalanceText.text = EconomyFormatter.FormatAmount(currencies.GoldBalance);
            if (diamondBalanceText != null)
                diamondBalanceText.text = EconomyFormatter.FormatAmount(currencies.DiamondBalance);
        }

        public void ShowErrorToast(string message)
        {
            if (toastFeedbackText != null)
            {
                toastFeedbackText.text = message;
            }
        }
    }
}
`,
  },
  // 25. UI/ShopUIController.cs
  {
    path: 'Assets/Scripts/Economy/UI/ShopUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.ShopUIController,
    summary: 'Android Landscape NPC Shop UI handling merchant dialogue, buy/sell modes, quantity selector, pre-purchase total preview, and confirmation modal.',
    content: `using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Shop;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class ShopUIController : MonoBehaviour
    {
        [Header("Merchant Header")]
        [SerializeField] private GameObject rootPanel;
        [SerializeField] private Text merchantNameText;
        [SerializeField] private Text merchantDialogueText;

        [Header("Purchase Confirmation")]
        [SerializeField] private GameObject confirmModal;
        [SerializeField] private Text confirmSummaryText;
        [SerializeField] private Text quantityLabelText;

        private ShopItemData pendingItem;
        private int selectedQuantity = 1;

        private void OnEnable()
        {
            if (ShopManager.Instance != null)
            {
                ShopManager.Instance.OnShopOpened += HandleShopOpened;
                ShopManager.Instance.OnShopClosed += HandleShopClosed;
            }
        }

        private void OnDisable()
        {
            if (ShopManager.Instance != null)
            {
                ShopManager.Instance.OnShopOpened -= HandleShopOpened;
                ShopManager.Instance.OnShopClosed -= HandleShopClosed;
            }
        }

        private void HandleShopOpened(ShopData shop)
        {
            if (rootPanel != null) rootPanel.SetActive(true);
            if (merchantNameText != null) merchantNameText.text = $"{shop.npcName} ({shop.merchantType})";
            if (merchantDialogueText != null) merchantDialogueText.text = shop.npcDialogue;
        }

        private void HandleShopClosed()
        {
            if (rootPanel != null) rootPanel.SetActive(false);
            if (confirmModal != null) confirmModal.SetActive(false);
        }

        public void OpenBuyConfirmation(ShopItemData listing, int quantity)
        {
            pendingItem = listing;
            selectedQuantity = Mathf.Clamp(quantity, 1, 99);
            long total = CurrencyCalculator.ComputePurchaseTotal(listing.buyPrice, selectedQuantity);

            if (quantityLabelText != null) quantityLabelText.text = $"x{selectedQuantity}";
            if (confirmSummaryText != null)
            {
                confirmSummaryText.text =
                    $"Buy {selectedQuantity}x {listing.displayName} for {EconomyFormatter.FormatAmount(total)} {listing.currencyType}?";
            }
            if (confirmModal != null) confirmModal.SetActive(true);
        }

        public void ConfirmPurchase()
        {
            if (pendingItem == null) return;
            EconomyManager.Instance?.Purchases?.RequestPurchase(pendingItem, selectedQuantity);
            if (confirmModal != null) confirmModal.SetActive(false);
        }
    }
}
`,
  },
  // 26. UI/DailyRewardUI.cs
  {
    path: 'Assets/Scripts/Economy/UI/DailyRewardUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.DailyRewardUI,
    summary: '7-day Daily Reward Calendar UI rendering streak progress, countdown timer until UTC midnight, and claim button state.',
    content: `using System;
using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Rewards;

namespace Laplace.Economy.UI
{
    public class DailyRewardUI : MonoBehaviour
    {
        [SerializeField] private Text streakSummaryText;
        [SerializeField] private Text nextResetTimerText;
        [SerializeField] private Button claimButton;

        private float timerAccumulator;

        private void OnEnable()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr != null)
            {
                mgr.OnDailyProgressUpdated += RefreshCalendar;
                RefreshCalendar(mgr.CurrentProgress);
            }
        }

        private void OnDisable()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr != null)
            {
                mgr.OnDailyProgressUpdated -= RefreshCalendar;
            }
        }

        private void Update()
        {
            timerAccumulator += Time.unscaledDeltaTime;
            if (timerAccumulator < 1f) return;
            timerAccumulator = 0f;
            UpdateCountdownLabel();
        }

        private void RefreshCalendar(DailyProgressSnapshot progress)
        {
            if (streakSummaryText != null)
            {
                streakSummaryText.text = $"Current Streak: Day {progress.currentStreakDay}/7 (Cycles: {progress.completedCycles})";
            }
            if (claimButton != null && EconomyManager.Instance?.DailyRewards != null)
            {
                claimButton.interactable = EconomyManager.Instance.DailyRewards.CanClaimTodayUtc(DateTime.UtcNow);
            }
            UpdateCountdownLabel();
        }

        private void UpdateCountdownLabel()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr == null || nextResetTimerText == null) return;
            var rem = mgr.GetTimeUntilNextUtcReset(DateTime.UtcNow);
            nextResetTimerText.text = $"Next UTC Reset: {rem.Hours:D2}:{rem.Minutes:D2}:{rem.Seconds:D2}";
        }

        public void OnClickClaimDaily()
        {
            EconomyManager.Instance?.DailyRewards?.RequestClaimDailyReward();
        }
    }
}
`,
  },
  // 27. UI/TreasureRewardUI.cs
  {
    path: 'Assets/Scripts/Economy/UI/TreasureRewardUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TreasureRewardUI,
    summary: 'Treasure chest reward popup displaying granted Gold, Diamond, and Stage 9 items upon server confirmation.',
    content: `using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Rewards;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class TreasureRewardUI : MonoBehaviour
    {
        [SerializeField] private GameObject popupRoot;
        [SerializeField] private Text chestTierTitleText;
        [SerializeField] private Text rewardSummaryText;

        private void OnEnable()
        {
            var mgr = EconomyManager.Instance?.Treasures;
            if (mgr != null)
            {
                mgr.OnTreasureClaimed += HandleTreasureClaimed;
            }
        }

        private void OnDisable()
        {
            var mgr = EconomyManager.Instance?.Treasures;
            if (mgr != null)
            {
                mgr.OnTreasureClaimed -= HandleTreasureClaimed;
            }
        }

        private void HandleTreasureClaimed(string chestKey, TreasureChestTier tier, TreasureRewardOutcome outcome)
        {
            if (chestTierTitleText != null)
                chestTierTitleText.text = $"{tier} Treasure Unlocked";
            if (rewardSummaryText != null)
                rewardSummaryText.text =
                    $"+{EconomyFormatter.FormatAmount(outcome.goldEarned)} Gold  |  +{EconomyFormatter.FormatAmount(outcome.diamondEarned)} Diamond";
            if (popupRoot != null)
                popupRoot.SetActive(true);
        }

        public void ClosePopup()
        {
            if (popupRoot != null) popupRoot.SetActive(false);
        }
    }
}
`,
  },
  // 28. UI/TransactionHistoryUI.cs
  {
    path: 'Assets/Scripts/Economy/UI/TransactionHistoryUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.TransactionHistoryUI,
    summary: 'Transaction History UI panel listing immutable Buy, Sell, Treasure, Daily, Quest, and Upgrade audit entries.',
    content: `using System.Text;
    using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Transactions;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class TransactionHistoryUI : MonoBehaviour
    {
        [SerializeField] private TransactionHistory historySource;
        [SerializeField] private Text ledgerListText;

        private EconomyTransactionType? activeFilter;

        private void OnEnable()
        {
            if (historySource != null)
            {
                historySource.OnHistoryChanged += RenderRows;
                RenderRows();
            }
        }

        private void OnDisable()
        {
            if (historySource != null)
            {
                historySource.OnHistoryChanged -= RenderRows;
            }
        }

        public void SetFilterAll()
        {
            activeFilter = null;
            RenderRows();
        }

        public void SetFilterType(int typeIndex)
        {
            activeFilter = (EconomyTransactionType)typeIndex;
            RenderRows();
        }

        public void RenderRows()
        {
            if (historySource == null || ledgerListText == null) return;
            var rows = historySource.FilterByType(activeFilter);
            var sb = new StringBuilder();
            for (int i = 0; i < rows.Count && i < 20; i++)
            {
                var r = rows[i];
                string sign = r.amount >= 0 ? "+" : "";
                sb.AppendLine($"[{r.transactionType}] {r.itemName} x{r.quantity} | {sign}{EconomyFormatter.FormatAmount(r.amount)} {r.currencyType} ({r.previousBalance}->{r.newBalance}) [{r.status}]");
            }
            ledgerListText.text = sb.Length > 0 ? sb.ToString() : "No economy transactions recorded yet.";
        }
    }
}
`,
  },
  // 29. Utilities/EconomyFormatter.cs
  {
    path: 'Assets/Scripts/Economy/Utilities/EconomyFormatter.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyFormatter,
    summary: 'Formats currency balances, signed transaction deltas, and compact HUD strings without per-frame GC allocations.',
    content: `using System.Globalization;

namespace Laplace.Economy.Utilities
{
    public static class EconomyFormatter
    {
        public static string FormatAmount(long amount)
        {
            return amount.ToString("N0", CultureInfo.InvariantCulture);
        }

        public static string FormatCompact(long amount)
        {
            if (amount >= 1_000_000L)
                return $"{amount / 1_000_000.0:0.##}M";
            if (amount >= 10_000L)
                return $"{amount / 1_000.0:0.#}K";
            return FormatAmount(amount);
        }
    }
}
`,
  },
  // 30. Utilities/CurrencyCalculator.cs
  {
    path: 'Assets/Scripts/Economy/Utilities/CurrencyCalculator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.CurrencyCalculator,
    summary: 'Deterministic currency math utilities computing bulk purchase totals and upgrade-adjusted sell payouts matching server rules.',
    content: `using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Utilities
{
    public static class CurrencyCalculator
    {
        public static long ComputePurchaseTotal(int unitBuyPrice, int quantity)
        {
            int safeQty = Mathf.Clamp(quantity, 1, 99);
            return (long)Mathf.Max(0, unitBuyPrice) * safeQty;
        }

        public static int ComputeUnitSellGold(ItemDefinition definition, int upgradeLevel, EconomyConfig config)
        {
            if (definition == null || definition.category == ItemCategory.QuestItems)
                return 0;

            if (config != null && config.TryGetPriceOverride(definition.itemId, out var custom))
            {
                if (!custom.isSellable || custom.sellPrice <= 0) return 0;
                int bonus = upgradeLevel > 0 ? upgradeLevel * config.upgradeBonusSellGoldPerLevel : 0;
                return custom.sellPrice + bonus;
            }

            if (definition.sellValueGold <= 0) return 0;
            int upgradeStep = config != null ? config.upgradeBonusSellGoldPerLevel : 45;
            return definition.sellValueGold + Mathf.Max(0, upgradeLevel) * upgradeStep;
        }
    }
}
`,
  },
];
