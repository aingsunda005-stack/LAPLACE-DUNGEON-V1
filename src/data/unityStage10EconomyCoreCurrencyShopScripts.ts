import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE10_SCRIPT_GUIDS = {
  // Core (3)
  EconomyManager: 'fa000000000000000000000000000001',
  EconomyConfig: 'fa000000000000000000000000000002',
  EconomyValidator: 'fa000000000000000000000000000003',
  // Currency (4)
  CurrencyManager: 'fa000000000000000000000000000004',
  CurrencyData: 'fa000000000000000000000000000005',
  CurrencyStorage: 'fa000000000000000000000000000006',
  CurrencyNetworkSync: 'fa000000000000000000000000000007',
  // Shop (6)
  NPCShop: 'fa000000000000000000000000000008',
  ShopManager: 'fa000000000000000000000000000009',
  ShopData: 'fa00000000000000000000000000000a',
  ShopItemData: 'fa00000000000000000000000000000b',
  PurchaseManager: 'fa00000000000000000000000000000c',
  SellManager: 'fa00000000000000000000000000000d',
  // Rewards (4)
  TreasureRewardManager: 'fa00000000000000000000000000000e',
  DailyRewardManager: 'fa00000000000000000000000000000f',
  QuestRewardManager: 'fa000000000000000000000000000010',
  RewardData: 'fa000000000000000000000000000011',
  // Transactions (4)
  TransactionManager: 'fa000000000000000000000000000012',
  TransactionData: 'fa000000000000000000000000000013',
  TransactionHistory: 'fa000000000000000000000000000014',
  TransactionValidator: 'fa000000000000000000000000000015',
  // Database (2)
  EconomyDatabase: 'fa000000000000000000000000000016',
  EconomyRepository: 'fa000000000000000000000000000017',
  // UI (5)
  EconomyUIController: 'fa000000000000000000000000000018',
  ShopUIController: 'fa000000000000000000000000000019',
  DailyRewardUI: 'fa00000000000000000000000000001a',
  TreasureRewardUI: 'fa00000000000000000000000000001b',
  TransactionHistoryUI: 'fa00000000000000000000000000001c',
  // Utilities (2)
  EconomyFormatter: 'fa00000000000000000000000000001d',
  CurrencyCalculator: 'fa00000000000000000000000000001e',
} as const;

export const UNITY_STAGE10_CORE_CURRENCY_SHOP_SCRIPTS: UnityFileRecord[] = [
  // 1. Core/EconomyManager.cs
  {
    path: 'Assets/Scripts/Economy/Core/EconomyManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyManager,
    summary: 'Central persistent Economy coordinator bridging Stage 2 Account sessions, Stage 9 Inventory, NPC Shops, Rewards, and Transaction History.',
    content: `using System;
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
`,
  },
  // 2. Core/EconomyConfig.cs
  {
    path: 'Assets/Scripts/Economy/Core/EconomyConfig.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyConfig,
    summary: 'Master ScriptableObject holding currency definitions, default starter balances, price tables, and daily reward calendar rules.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Economy.Currency;

namespace Laplace.Economy.Core
{
    [Serializable]
    public struct ItemPriceConfig
    {
        public string itemId;
        public CurrencyType currencyType;
        public int buyPrice;
        public int sellPrice;
        public bool isSellable;
    }

    [CreateAssetMenu(fileName = "EconomyConfig_Master", menuName = "Laplace/Economy/Master Config")]
    public class EconomyConfig : ScriptableObject
    {
        [Header("Currency Definitions")]
        public CurrencyData goldCurrencyData;
        public CurrencyData diamondCurrencyData;

        [Header("Starter Defaults (Server Authoritative)")]
        [Min(0)] public long starterGold = 1850;
        [Min(0)] public long starterDiamond = 120;

        [Header("Global Price Rules")]
        [Range(0.1f, 1.0f)] public float defaultSellBackRatio = 0.45f;
        [Min(1)] public int upgradeBonusSellGoldPerLevel = 45;
        public int maxSingleTransactionQuantity = 99;
        public int minRequestsIntervalMs = 150;

        [Header("Configurable Item Price Table")]
        public List<ItemPriceConfig> priceOverrides = new List<ItemPriceConfig>();

        public bool TryGetPriceOverride(string itemId, out ItemPriceConfig config)
        {
            for (int i = 0; i < priceOverrides.Count; i++)
            {
                if (priceOverrides[i].itemId == itemId)
                {
                    config = priceOverrides[i];
                    return true;
                }
            }
            config = default;
            return false;
        }
    }
}
`,
  },
  // 3. Core/EconomyValidator.cs
  {
    path: 'Assets/Scripts/Economy/Core/EconomyValidator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.EconomyValidator,
    summary: 'Strict server-authoritative pre-flight & server-side validator blocking insufficient funds, full bags, locked/equipped sells, and non-sellable QuestItems.',
    content: `using Laplace.Economy.Currency;
using Laplace.Economy.Shop;
using Laplace.Inventory.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Core
{
    public static class EconomyValidator
    {
        public static bool ValidatePurchase(
            CurrencyManager currencies,
            InventoryManager inventory,
            ShopItemData shopItem,
            int quantity,
            int remainingStock,
            int playerLevel,
            out string failureReason)
        {
            failureReason = string.Empty;

            if (shopItem == null)
            {
                failureReason = "Invalid shop item reference.";
                return false;
            }
            if (quantity < 1 || quantity > 99)
            {
                failureReason = "Quantity must be between 1 and 99.";
                return false;
            }
            if (shopItem.isCosmeticSkin && quantity != 1)
            {
                failureReason = "Cosmetic skins can only be unlocked once.";
                return false;
            }
            if (playerLevel < shopItem.requiredLevel)
            {
                failureReason = $"Requires Level {shopItem.requiredLevel}.";
                return false;
            }
            if (remainingStock >= 0 && quantity > remainingStock)
            {
                failureReason = $"Insufficient shop stock ({remainingStock} left).";
                return false;
            }

            long totalCost = (long)shopItem.buyPrice * quantity;
            if (currencies == null || !currencies.HasSufficientBalance(shopItem.currencyType, totalCost))
            {
                failureReason = $"Insufficient {shopItem.currencyType} balance (need {totalCost}).";
                return false;
            }

            if (!shopItem.isCosmeticSkin && inventory != null)
            {
                int neededSlots = shopItem.maxStack > 1
                    ? UnityEngine.Mathf.CeilToInt((float)quantity / shopItem.maxStack)
                    : quantity;

                if (inventory.FreeSlotCount < neededSlots)
                {
                    failureReason = $"Not enough Inventory capacity (need {neededSlots} free slot(s)).";
                    return false;
                }
            }

            return true;
        }

        public static bool ValidateSellItem(
            InventoryManager inventory,
            ItemInstance instance,
            ItemDefinition definition,
            int quantity,
            int unitSellPrice,
            out string failureReason)
        {
            failureReason = string.Empty;

            if (instance == null || definition == null)
            {
                failureReason = "Invalid item ownership reference.";
                return false;
            }
            if (inventory != null && inventory.IsInstanceEquipped(instance.instanceId))
            {
                failureReason = "Equipped equipment cannot be sold. Unequip it first.";
                return false;
            }
            if (instance.isLocked)
            {
                failureReason = "Locked items cannot be sold. Unlock the item first.";
                return false;
            }
            if (definition.category == ItemCategory.QuestItems)
            {
                failureReason = "Quest Items are non-sellable.";
                return false;
            }
            if (unitSellPrice <= 0)
            {
                failureReason = $"{definition.itemName} is non-sellable.";
                return false;
            }
            if (quantity < 1 || quantity > instance.quantity)
            {
                failureReason = $"Invalid sell quantity (1..{instance.quantity}).";
                return false;
            }

            return true;
        }
    }
}
`,
  },
  // 4. Currency/CurrencyManager.cs
  {
    path: 'Assets/Scripts/Economy/Currency/CurrencyManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.CurrencyManager,
    summary: 'Authoritative dual-currency manager maintaining separate Gold and Diamond balances with server-sync events.',
    content: `using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Currency
{
    public class CurrencyManager : MonoBehaviour
    {
        [SerializeField] private CurrencyData goldConfig;
        [SerializeField] private CurrencyData diamondConfig;
        [SerializeField] private CurrencyStorage currencyStorage;
        [SerializeField] private CurrencyNetworkSync networkSync;

        public long GoldBalance { get; private set; }
        public long DiamondBalance { get; private set; }

        public event Action<CurrencyType, long, long> OnBalanceChanged; // type, prev, current

        public long GetBalance(CurrencyType type)
        {
            return type == CurrencyType.Gold ? GoldBalance : DiamondBalance;
        }

        public long GetMaxBalance(CurrencyType type)
        {
            if (type == CurrencyType.Gold)
                return goldConfig != null ? goldConfig.maxBalance : 99_999_999L;
            return diamondConfig != null ? diamondConfig.maxBalance : 9_999_999L;
        }

        public bool HasSufficientBalance(CurrencyType type, long amount)
        {
            return amount >= 0 && GetBalance(type) >= amount;
        }

        /// <summary>
        /// Applies authoritative balances received from Firebase / NGO Dedicated Server.
        /// Clients cannot fabricate currency directly.
        /// </summary>
        public void ApplyServerBalances(long gold, long diamond)
        {
            long prevGold = GoldBalance;
            long prevDia = DiamondBalance;

            GoldBalance = Math.Clamp(gold, 0L, GetMaxBalance(CurrencyType.Gold));
            DiamondBalance = Math.Clamp(diamond, 0L, GetMaxBalance(CurrencyType.Diamond));

            currencyStorage?.CacheServerSnapshot(GoldBalance, DiamondBalance);

            if (InventoryManager.Instance != null)
            {
                InventoryManager.Instance.SyncGoldFromServer((int)Math.Min(int.MaxValue, GoldBalance));
            }

            if (prevGold != GoldBalance)
                OnBalanceChanged?.Invoke(CurrencyType.Gold, prevGold, GoldBalance);
            if (prevDia != DiamondBalance)
                OnBalanceChanged?.Invoke(CurrencyType.Diamond, prevDia, DiamondBalance);
        }

        public void ResetSessionBalances()
        {
            long prevGold = GoldBalance;
            long prevDia = DiamondBalance;
            GoldBalance = 0;
            DiamondBalance = 0;
            currencyStorage?.ClearLocalCache();
            OnBalanceChanged?.Invoke(CurrencyType.Gold, prevGold, 0);
            OnBalanceChanged?.Invoke(CurrencyType.Diamond, prevDia, 0);
        }

        public void RequestServerBalanceSync()
        {
            networkSync?.RequestServerSyncRpc();
        }
    }
}
`,
  },
  // 5. Currency/CurrencyData.cs
  {
    path: 'Assets/Scripts/Economy/Currency/CurrencyData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.CurrencyData,
    summary: 'ScriptableObject metadata describing Gold and Diamond currencies, icons, caps, and descriptions.',
    content: `using UnityEngine;

namespace Laplace.Economy.Currency
{
    public enum CurrencyType
    {
        Gold = 0,
        Diamond = 1
    }

    [CreateAssetMenu(fileName = "CurrencyData_Gold", menuName = "Laplace/Economy/Currency Data")]
    public class CurrencyData : ScriptableObject
    {
        [Header("Identity")]
        public string currencyId = "gold";
        public string currencyName = "Gold";
        public CurrencyType currencyType = CurrencyType.Gold;

        [Header("Presentation")]
        public Sprite currencyIcon;
        [TextArea(2, 4)]
        public string description = "Primary currency earned from monsters, dungeons, quests, and chests.";
        public Color accentColor = new Color(0.85f, 0.47f, 0.02f, 1f);

        [Header("Limits")]
        [Min(1)] public long maxBalance = 99_999_999L;
        [Min(0)] public long initialBalance = 1850L;
    }
}
`,
  },
  // 6. Currency/CurrencyStorage.cs
  {
    path: 'Assets/Scripts/Economy/Currency/CurrencyStorage.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.CurrencyStorage,
    summary: 'Backend-backed storage wrapper keeping last verified server snapshot in memory/read-only cache; never uses PlayerPrefs as currency authority.',
    content: `using UnityEngine;

namespace Laplace.Economy.Currency
{
    /// <summary>
    /// Stores transient UI read-cache synchronized from Firestore / Dedicated Server.
    /// Never persists authoritative Gold or Diamond balances into PlayerPrefs.
    /// </summary>
    public class CurrencyStorage : MonoBehaviour
    {
        public long LastVerifiedGold { get; private set; }
        public long LastVerifiedDiamond { get; private set; }
        public bool HasVerifiedSnapshot { get; private set; }

        public void CacheServerSnapshot(long gold, long diamond)
        {
            LastVerifiedGold = gold;
            LastVerifiedDiamond = diamond;
            HasVerifiedSnapshot = true;
        }

        public void ClearLocalCache()
        {
            LastVerifiedGold = 0;
            LastVerifiedDiamond = 0;
            HasVerifiedSnapshot = false;
        }
    }
}
`,
  },
  // 7. Currency/CurrencyNetworkSync.cs
  {
    path: 'Assets/Scripts/Economy/Currency/CurrencyNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.CurrencyNetworkSync,
    summary: 'NGO NetworkBehaviour synchronizing authoritative Gold and Diamond balances from server to owning client only.',
    content: `using Unity.Netcode;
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
`,
  },
  // 8. Shop/NPCShop.cs
  {
    path: 'Assets/Scripts/Economy/Shop/NPCShop.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.NPCShop,
    summary: 'World-space NPC Merchant interactable placed in Hub Plaza or Dungeon Safe Room supporting proximity prompts and UI opening.',
    content: `using UnityEngine;
using Laplace.WorldSystem.Interaction;

namespace Laplace.Economy.Shop
{
    public class NPCShop : MonoBehaviour, IInteractable
    {
        [Header("Merchant Profile")]
        [SerializeField] private ShopData shopData;
        [SerializeField] private string interactionPrompt = "Trade with Merchant";
        [SerializeField] private Animator npcAnimator;
        [SerializeField] private bool isCurrentlyAvailable = true;

        public ShopData Data => shopData;
        public bool IsAvailable => isCurrentlyAvailable && shopData != null && shopData.isAvailable;

        public string GetPromptText()
        {
            if (shopData == null) return interactionPrompt;
            return $"[{shopData.merchantType}] {shopData.npcName}";
        }

        public bool CanInteract(GameObject interactor)
        {
            return IsAvailable && interactor != null;
        }

        public void Interact(GameObject interactor)
        {
            if (!CanInteract(interactor)) return;

            if (npcAnimator != null)
            {
                npcAnimator.SetTrigger("Greet");
            }

            ShopManager.Instance?.OpenShop(shopData);
        }

        public void SetAvailability(bool available)
        {
            isCurrentlyAvailable = available;
        }
    }
}
`,
  },
  // 9. Shop/ShopManager.cs
  {
    path: 'Assets/Scripts/Economy/Shop/ShopManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.ShopManager,
    summary: 'Manages all 6 NPC Shop categories, active merchant state, stock tracking, and buy/sell routing.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Shop
{
    public class ShopManager : MonoBehaviour
    {
        public static ShopManager Instance { get; private set; }

        [Header("Configured Merchant Shops")]
        [SerializeField] private List<ShopData> registeredShops = new List<ShopData>();

        private readonly Dictionary<string, int> remainingStockByListingId = new Dictionary<string, int>();

        public ShopData ActiveShop { get; private set; }
        public IReadOnlyList<ShopData> RegisteredShops => registeredShops;

        public event Action<ShopData> OnShopOpened;
        public event Action OnShopClosed;
        public event Action<string, int> OnShopStockUpdated;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            InitializeDefaultStocks();
        }

        private void InitializeDefaultStocks()
        {
            remainingStockByListingId.Clear();
            foreach (var shop in registeredShops)
            {
                if (shop == null) continue;
                foreach (var item in shop.listings)
                {
                    if (item != null)
                    {
                        remainingStockByListingId[item.shopItemId] = item.stockLimit;
                    }
                }
            }
        }

        public void OpenShop(ShopData shopData)
        {
            if (shopData == null || !shopData.isAvailable) return;
            ActiveShop = shopData;
            OnShopOpened?.Invoke(shopData);
        }

        public void CloseActiveShop()
        {
            ActiveShop = null;
            OnShopClosed?.Invoke();
        }

        public int GetRemainingStock(string shopItemId)
        {
            return remainingStockByListingId.TryGetValue(shopItemId, out int stock) ? stock : -1;
        }

        public void ApplyServerStockUpdate(string shopItemId, int remainingStock)
        {
            remainingStockByListingId[shopItemId] = remainingStock;
            OnShopStockUpdated?.Invoke(shopItemId, remainingStock);
        }

        public ShopItemData FindListingById(string shopItemId)
        {
            foreach (var shop in registeredShops)
            {
                if (shop == null) continue;
                foreach (var item in shop.listings)
                {
                    if (item != null && item.shopItemId == shopItemId)
                        return item;
                }
            }
            return null;
        }
    }
}
`,
  },
  // 10. Shop/ShopData.cs
  {
    path: 'Assets/Scripts/Economy/Shop/ShopData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.ShopData,
    summary: 'ScriptableObject defining an NPC Merchant profile (General, Weapon, Armor, Accessory, Material, Premium), dialogue, location, and inventory.',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Shop
{
    public enum NPCMerchantType
    {
        GeneralMerchant = 0,
        WeaponMerchant = 1,
        ArmorMerchant = 2,
        AccessoryMerchant = 3,
        MaterialMerchant = 4,
        PremiumMerchant = 5
    }

    public enum ShopPlacementLocation
    {
        HubPlaza = 0,
        DungeonSafeRoom = 1
    }

    [CreateAssetMenu(fileName = "ShopData_Merchant", menuName = "Laplace/Economy/NPC Shop Data")]
    public class ShopData : ScriptableObject
    {
        [Header("NPC Identity")]
        public string npcId = "npc_general_elara";
        public string npcName = "Elara, Guild Quartermaster";
        public NPCMerchantType merchantType = NPCMerchantType.GeneralMerchant;
        public ShopPlacementLocation placement = ShopPlacementLocation.HubPlaza;
        public Sprite npcAvatar;
        public GameObject npcModelPrefab;

        [Header("Dialogue & Availability")]
        [TextArea(2, 4)]
        public string npcDialogue = "Stock up on Crimson Flasks before entering the dungeon.";
        public bool isAvailable = true;

        [Header("Shop Inventory")]
        public List<ShopItemData> listings = new List<ShopItemData>();
    }
}
`,
  },
  // 11. Shop/ShopItemData.cs
  {
    path: 'Assets/Scripts/Economy/Shop/ShopItemData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.ShopItemData,
    summary: 'ScriptableObject item listing entry specifying currency type (Gold/Diamond), buy/sell price, stock limit, required level, and Stage 9 item binding.',
    content: `using UnityEngine;
using Laplace.Economy.Currency;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Shop
{
    [CreateAssetMenu(fileName = "ShopItem_Entry", menuName = "Laplace/Economy/Shop Item Data")]
    public class ShopItemData : ScriptableObject
    {
        [Header("Binding")]
        public string shopItemId = "shop_gen_crimson_potion";
        public ItemDefinition linkedItemDefinition;
        public string itemId = "con_crimson_potion";
        public string displayName = "Crimson Vitality Flask";
        public int maxStack = 99;

        [Header("Pricing & Currency")]
        public CurrencyType currencyType = CurrencyType.Gold;
        [Min(1)] public int buyPrice = 60;
        [Min(0)] public int sellPrice = 25;
        public bool isSellable = true;

        [Header("Stock & Requirements")]
        [Tooltip("-1 indicates unlimited stock")]
        public int stockLimit = -1;
        [Min(1)] public int requiredLevel = 1;

        [Header("Cosmetic / Premium")]
        public bool isCosmeticSkin;
        public string skinId;
    }
}
`,
  },
  // 12. Shop/PurchaseManager.cs
  {
    path: 'Assets/Scripts/Economy/Shop/PurchaseManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.PurchaseManager,
    summary: 'Handles client-confirmed single/multi-quantity purchases routed atomically through server validation, currency deduction, Inventory grant, and transaction logging.',
    content: `using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;
using Laplace.Level;

namespace Laplace.Economy.Shop
{
    public class PurchaseManager : MonoBehaviour
    {
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        public event Action<ShopItemData, int, long> OnPurchaseSucceeded;
        public event Action<string> OnPurchaseFailed;

        public async void RequestPurchase(ShopItemData listing, int quantity)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnPurchaseFailed?.Invoke("Economy session is not authenticated.");
                return;
            }

            int remainingStock = ShopManager.Instance != null
                ? ShopManager.Instance.GetRemainingStock(listing.shopItemId)
                : listing.stockLimit;
            int playerLevel = AccountLevelManager.Instance != null
                ? AccountLevelManager.Instance.CurrentLevel
                : 1;

            if (!EconomyValidator.ValidatePurchase(
                    economy.Currencies,
                    InventoryManager.Instance,
                    listing,
                    quantity,
                    remainingStock,
                    playerLevel,
                    out string failReason))
            {
                OnPurchaseFailed?.Invoke(failReason);
                return;
            }

            string txId = $"buy_{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{Guid.NewGuid().ToString("N").Substring(0, 6)}";
            await economyDatabase.ProcessServerPurchaseAsync(
                economy.ActiveUid,
                listing.shopItemId,
                quantity,
                txId,
                onSuccess: (result) =>
                {
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    if (result.remainingStock >= -1)
                    {
                        ShopManager.Instance?.ApplyServerStockUpdate(listing.shopItemId, result.remainingStock);
                    }
                    if (!listing.isCosmeticSkin)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(listing.itemId, quantity, 0);
                    }
                    transactionManager?.RecordCommittedTransaction(result.transaction);
                    OnPurchaseSucceeded?.Invoke(listing, quantity, result.totalCost);
                },
                onFailure: (err) => OnPurchaseFailed?.Invoke(err));
        }
    }
}
`,
  },
  // 13. Shop/SellManager.cs
  {
    path: 'Assets/Scripts/Economy/Shop/SellManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE10_SCRIPT_GUIDS.SellManager,
    summary: 'Validates sellable items (blocking equipped, locked, and QuestItems), confirms sell payout, removes items from Stage 9 Inventory, and credits Gold via server.',
    content: `using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Economy.Utilities;
using Laplace.Inventory.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Shop
{
    public class SellManager : MonoBehaviour
    {
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        public event Action<ItemDefinition, int, long> OnSellSucceeded;
        public event Action<string> OnSellFailed;

        public int PreviewSellPricePerUnit(ItemInstance instance, ItemDefinition definition)
        {
            if (instance == null || definition == null) return 0;
            var config = EconomyManager.Instance != null ? EconomyManager.Instance.Config : null;
            return CurrencyCalculator.ComputeUnitSellGold(definition, instance.upgradeLevel, config);
        }

        public async void RequestSellItem(ItemInstance instance, ItemDefinition definition, int quantity)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnSellFailed?.Invoke("Economy session is not authenticated.");
                return;
            }

            int unitSell = PreviewSellPricePerUnit(instance, definition);
            if (!EconomyValidator.ValidateSellItem(
                    InventoryManager.Instance,
                    instance,
                    definition,
                    quantity,
                    unitSell,
                    out string failReason))
            {
                OnSellFailed?.Invoke(failReason);
                return;
            }

            string txId = $"sell_{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{Guid.NewGuid().ToString("N").Substring(0, 6)}";
            await economyDatabase.ProcessServerSellAsync(
                economy.ActiveUid,
                instance.instanceId,
                definition.itemId,
                quantity,
                txId,
                onSuccess: (result) =>
                {
                    InventoryManager.Instance?.RemoveValidatedServerItem(instance.instanceId, quantity);
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    transactionManager?.RecordCommittedTransaction(result.transaction);
                    OnSellSucceeded?.Invoke(definition, quantity, result.goldEarned);
                },
                onFailure: (err) => OnSellFailed?.Invoke(err));
        }
    }
}
`,
  },
];
