using System;
using UnityEngine;
using Laplace.Account;
using Laplace.Inventory.Core;
using Laplace.Economy.Currency;
using Laplace.Economy.Database;
using Laplace.Economy.Rewards;
using Laplace.Economy.Shop;
using Laplace.Economy.Transactions;

namespace Laplace.Economy.Core
{
    public class EconomyManager : MonoBehaviour
    {
        public static EconomyManager Instance { get; private set; }

        [Header("Configuration")]
        [SerializeField] private EconomyConfig economyConfig;

        [Header("Core Subsystems")]
        [SerializeField] private CurrencyManager currencyManager;
        [SerializeField] private ShopManager shopManager;
        [SerializeField] private PurchaseManager purchaseManager;
        [SerializeField] private SellManager sellManager;
        [SerializeField] private TreasureRewardManager treasureRewardManager;
        [SerializeField] private DailyRewardManager dailyRewardManager;
        [SerializeField] private QuestRewardManager questRewardManager;
        [SerializeField] private TransactionManager transactionManager;
        [SerializeField] private EconomyDatabase economyDatabase;

        public EconomyConfig Config => economyConfig;
        public CurrencyManager Currencies => currencyManager;
        public ShopManager Shops => shopManager;
        public PurchaseManager Purchases => purchaseManager;
        public SellManager Sells => sellManager;
        public TreasureRewardManager Treasures => treasureRewardManager;
        public DailyRewardManager DailyRewards => dailyRewardManager;
        public QuestRewardManager QuestRewards => questRewardManager;
        public TransactionManager Transactions => transactionManager;

        public event Action OnEconomyInitialized;
        public event Action<string> OnEconomyError;

        private string activeUid;
        private string activePlayerId;
        private bool isInitialized;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        private void OnEnable()
        {
            if (AuthManager.Instance != null)
            {
                AuthManager.Instance.OnLoginSuccess += HandleAccountAuthenticated;
                AuthManager.Instance.OnLogoutCompleted += HandleAccountLoggedOut;
            }
        }

        private void OnDisable()
        {
            if (AuthManager.Instance != null)
            {
                AuthManager.Instance.OnLoginSuccess -= HandleAccountAuthenticated;
                AuthManager.Instance.OnLogoutCompleted -= HandleAccountLoggedOut;
            }
        }

        private void HandleAccountAuthenticated(string uid)
        {
            string playerId = ProfileManager.Instance != null ? ProfileManager.Instance.CurrentPlayerId : string.Empty;
            InitializeForPlayer(uid, playerId);
        }

        private void HandleAccountLoggedOut()
        {
            activeUid = string.Empty;
            activePlayerId = string.Empty;
            isInitialized = false;
            currencyManager?.ResetSessionBalances();
            transactionManager?.ClearLocalCache();
        }

        public async void InitializeForPlayer(string uid, string playerId)
        {
            if (string.IsNullOrEmpty(uid))
            {
                RaiseError("Cannot initialize Economy without verified Account UID.");
                return;
            }

            activeUid = uid;
            activePlayerId = playerId;

            if (economyDatabase != null)
            {
                await economyDatabase.LoadEconomyStateAsync(uid, playerId, (loadedState) =>
                {
                    if (currencyManager != null)
                    {
                        currencyManager.ApplyServerBalances(loadedState.gold, loadedState.diamond);
                    }
                    if (InventoryManager.Instance != null)
                    {
                        InventoryManager.Instance.SyncGoldFromServer(loadedState.gold);
                    }
                    dailyRewardManager?.ApplyLoadedProgress(loadedState.dailyProgress);
                    treasureRewardManager?.ApplyClaimedKeys(loadedState.claimedTreasureKeys);
                    transactionManager?.LoadTransactions(loadedState.recentTransactions);
                    isInitialized = true;
                    OnEconomyInitialized?.Invoke();
                }, RaiseError);
            }
        }

        public void RaiseError(string message)
        {
            Debug.LogWarning($"[EconomyManager] {message}");
            OnEconomyError?.Invoke(message);
        }

        public bool IsReady => isInitialized && !string.IsNullOrEmpty(activeUid);
        public string ActiveUid => activeUid;
        public string ActivePlayerId => activePlayerId;
    }
}
