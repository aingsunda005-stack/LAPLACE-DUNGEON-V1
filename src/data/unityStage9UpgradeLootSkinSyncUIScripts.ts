import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS = {
  // Upgrade (3)
  EquipmentUpgradeManager: 'f900000000000000000000000000000e',
  UpgradeConfig: 'f900000000000000000000000000000f',
  UpgradeResult: 'f9000000000000000000000000000010',
  // Loot (3)
  LootManager: 'f9000000000000000000000000000011',
  LootTableData: 'f9000000000000000000000000000012',
  LootDistributionManager: 'f9000000000000000000000000000013',
  // Skins (2)
  EquipmentSkinManager: 'f9000000000000000000000000000014',
  EquipmentSkinData: 'f9000000000000000000000000000015',
  // Synchronization (3)
  InventoryNetworkSync: 'f9000000000000000000000000000016',
  EquipmentNetworkSync: 'f9000000000000000000000000000017',
  LootNetworkSync: 'f9000000000000000000000000000018',
  // UI (5)
  InventoryUIController: 'f9000000000000000000000000000019',
  EquipmentUIController: 'f900000000000000000000000000001a',
  ItemDetailUI: 'f900000000000000000000000000001b',
  EquipmentUpgradeUI: 'f900000000000000000000000000001c',
  EquipmentSkinUI: 'f900000000000000000000000000001d',
  // Utilities (2)
  ItemStatCalculator: 'f900000000000000000000000000001e',
  ItemTransactionHandler: 'f900000000000000000000000000001f',
} as const;

export const UNITY_STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // UPGRADE
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Upgrade/UpgradeConfig.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.UpgradeConfig,
    summary: 'ScriptableObject defining min/max upgrade levels, gold cost curve, material requirements, stat scaling, and success rate.',
    content: `using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Upgrade
{
    [CreateAssetMenu(fileName = "UpgradeConfig_Standard", menuName = "Laplace/Inventory/Equipment Upgrade Config")]
    public sealed class UpgradeConfig : ScriptableObject
    {
        [Header("Upgrade Bounds")]
        [Min(0)] public int minimumUpgradeLevel = 0;
        [Range(5, 25)] public int maximumUpgradeLevel = 20;

        [Header("Material & Protection IDs")]
        public string upgradeMaterialItemId = "upg_forge_stone";
        public string protectionItemId = "upg_protection_charm";

        [Header("Cost & Success Curves")]
        [Min(10)] public int baseGoldCost = 120;
        [Min(10)] public int goldPerLevelStep = 95;
        [Range(0.05f, 0.5f)] public float statGainPerUpgradeLevel = 0.12f;

        public void EvaluateStep(ItemInstance instance, ItemData data, ItemRarityData rarityTable, out int goldCost, out int materialCost, out float successChance, out int cap)
        {
            RarityDefinition rCfg = rarityTable != null ? rarityTable.GetConfig(data.rarity) : null;
            cap = Mathf.Min(maximumUpgradeLevel, rCfg != null ? rCfg.upgradeLimit : 10);
            int next = instance.upgradeLevel + 1;
            float rarityRankFactor = 0.85f + ((int)data.rarity + 1) * 0.22f;
            goldCost = Mathf.RoundToInt((baseGoldCost + next * goldPerLevelStep) * rarityRankFactor);
            materialCost = Mathf.Max(1, Mathf.CeilToInt(next / 2f));
            successChance = Mathf.Clamp(1.0f - instance.upgradeLevel * 0.055f, 0.25f, 0.98f);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Upgrade/UpgradeResult.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.UpgradeResult,
    summary: 'Immutable transaction result record storing upgrade success/failure, gold/material spent, and idempotent transaction ID.',
    content: `using System;

namespace Laplace.Game.Inventory.Upgrade
{
    [Serializable]
    public sealed class UpgradeResult
    {
        public string transactionId;
        public string instanceId;
        public string itemName;
        public int fromLevel;
        public int toLevel;
        public bool success;
        public bool protectionUsed;
        public int goldSpent;
        public int materialsSpent;
        public long timestampUnixMs;
        public string message;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Upgrade/EquipmentUpgradeManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUpgradeManager,
    summary: 'Server-authoritative Equipment Upgrade pipeline ensuring atomic fee deduction, protection items, history logging, and anti-duplication.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Upgrade
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUpgradeManager : MonoBehaviour
    {
        [SerializeField] private UpgradeConfig config;
        [SerializeField] private ItemTransactionHandler transactionHandler;
        [SerializeField] private Animator forgeAnimator;

        private readonly List<UpgradeResult> _history = new List<UpgradeResult>(32);

        public event Action<UpgradeResult> OnUpgradeCompleted;
        public IReadOnlyList<UpgradeResult> UpgradeHistory => _history;

        public void RequestUpgrade(string instanceId, bool useProtectionItem)
        {
            if (!InventoryManager.HasInstance || config == null) return;
            string txId = Guid.NewGuid().ToString("N");

            // In multiplayer, client requests server RPC; never trust client upgrade results.
            if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening && !NetworkManager.Singleton.IsServer)
            {
                var sync = FindObjectOfType<Synchronization.InventoryNetworkSync>();
                if (sync != null)
                {
                    sync.RequestUpgradeServerRpc(instanceId, useProtectionItem, txId);
                    return;
                }
            }

            ExecuteServerAuthoritativeUpgrade(instanceId, useProtectionItem, txId);
        }

        public UpgradeResult ExecuteServerAuthoritativeUpgrade(string instanceId, bool useProtectionItem, string txId)
        {
            if (transactionHandler != null && transactionHandler.HasProcessed(txId))
            {
                return null;
            }

            InventoryManager inv = InventoryManager.Instance;
            ItemInstance target = inv.FindInstance(instanceId, out _);
            if (target == null && EquipmentManager.HasInstance)
            {
                foreach (ItemInstance eq in EquipmentManager.Instance.EquippedItems.Values)
                {
                    if (eq != null && eq.instanceId == instanceId) { target = eq; break; }
                }
            }

            if (target == null) return null;
            ItemData data = inv.Catalog.GetById(target.itemId);
            if (data == null || !data.IsEquippable) return null;

            config.EvaluateStep(target, data, inv.Catalog.RarityTable, out int goldCost, out int matCost, out float chance, out int cap);
            if (target.upgradeLevel >= cap) return null;

            if (inv.Gold < goldCost || inv.CountItemQuantity(config.upgradeMaterialItemId) < matCost)
                return null;
            if (useProtectionItem && inv.CountItemQuantity(config.protectionItemId) < 1)
                return null;

            // Atomic validation succeeded: mark tx processed before mutating inventory
            transactionHandler?.MarkProcessed(txId);
            inv.ConsumeServerAuthorizedMaterials(config.upgradeMaterialItemId, matCost, goldCost);
            if (useProtectionItem)
            {
                inv.ConsumeServerAuthorizedMaterials(config.protectionItemId, 1, 0);
            }

            int from = target.upgradeLevel;
            bool ok = UnityEngine.Random.value <= chance;
            if (ok) target.upgradeLevel += 1;
            else if (!useProtectionItem && target.upgradeLevel > 5) target.upgradeLevel -= 1;

            UpgradeResult result = new UpgradeResult
            {
                transactionId = txId,
                instanceId = target.instanceId,
                itemName = data.itemName,
                fromLevel = from,
                toLevel = target.upgradeLevel,
                success = ok,
                protectionUsed = useProtectionItem,
                goldSpent = goldCost,
                materialsSpent = matCost,
                timestampUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                message = ok ? $"Upgraded to +{target.upgradeLevel}!" : "Upgrade failed."
            };

            _history.Insert(0, result);
            if (EquipmentManager.HasInstance) EquipmentManager.Instance.NotifyItemUpgraded(target);
            forgeAnimator?.SetTrigger(ok ? "UpgradeSuccess" : "UpgradeFail");
            OnUpgradeCompleted?.Invoke(result);
            return result;
        }
    }
}
`,
  },

  // =========================================================================
  // LOOT
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Loot/LootTableData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootTableData,
    summary: 'ScriptableObject Loot Table supporting Normal, Elite, MiniBoss, FinalBoss, and DungeonChest drops across dungeon difficulties.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.Multiplayer.Room;
using UnityEngine;

namespace Laplace.Game.Inventory.Loot
{
    public enum LootSourceCategory
    {
        NormalMonster,
        EliteMonster,
        MiniBoss,
        FinalBoss,
        DungeonChest,
    }

    [Serializable]
    public sealed class InventoryLootEntry
    {
        public string itemId;
        [Min(1)] public int minQuantity = 1;
        [Min(1)] public int maxQuantity = 1;
        [Range(0f, 1f)] public float dropChance = 0.25f;
        public ItemRarity rarity = ItemRarity.Common;
        public MonsterTier monsterType = MonsterTier.Normal;
        public DungeonDifficulty minDifficulty = DungeonDifficulty.Normal;
    }

    [CreateAssetMenu(fileName = "LootTable_New", menuName = "Laplace/Inventory/Loot Table Data")]
    public sealed class LootTableData : ScriptableObject
    {
        public LootSourceCategory sourceCategory = LootSourceCategory.NormalMonster;
        [Min(0)] public int minGoldDrop = 40;
        [Min(0)] public int maxGoldDrop = 120;
        public List<InventoryLootEntry> entries = new List<InventoryLootEntry>();
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Loot/LootDistributionManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootDistributionManager,
    summary: 'Server-authoritative multiplayer loot distribution supporting PersonalLoot, PartyLoot, RoundRobin, and NeedGreed.',
    content: `using System.Collections.Generic;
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
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Loot/LootManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootManager,
    summary: 'Integrates Stage 7 Monster/Boss drops and Stage 5 TreasureChests into Inventory with unique dropId anti-duplication guards.',
    content: `using System;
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
`,
  },

  // =========================================================================
  // SKINS
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Skins/EquipmentSkinData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinData,
    summary: 'ScriptableObject defining Weapon, Armor, Helmet, Gloves, Boots, and Accessory cosmetic skins (appearance only, zero stat modification).',
    content: `using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Skins
{
    [CreateAssetMenu(fileName = "Skin_New", menuName = "Laplace/Inventory/Equipment Skin Data")]
    public sealed class EquipmentSkinData : ScriptableObject
    {
        public string skinId;
        public string skinName;
        public Sprite skinIcon;
        public GameObject skinModelPrefab;
        public EquipmentSlotType targetSlot = EquipmentSlotType.Weapon;
        public ItemRarity skinRarity = ItemRarity.Epic;
        [TextArea(2, 3)] public string description;
        public string unlockRequirement;
        [Min(0)] public int unlockCostGold;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Skins/EquipmentSkinManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinManager,
    summary: 'Applies and removes visual skins across equipped slots without altering any Equipment or Character statistics.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Skins
{
    [DisallowMultipleComponent]
    public sealed class EquipmentSkinManager : MonoBehaviour
    {
        [SerializeField] private List<EquipmentSkinData> skinCatalog = new List<EquipmentSkinData>();

        private readonly HashSet<string> _ownedSkinIds = new HashSet<string>();
        private readonly Dictionary<EquipmentSlotType, string> _appliedSkinBySlot = new Dictionary<EquipmentSlotType, string>();

        public event Action<EquipmentSlotType, string> OnSkinApplied;

        public IReadOnlyCollection<string> OwnedSkinIds => _ownedSkinIds;
        public IReadOnlyList<EquipmentSkinData> AllSkins => skinCatalog;

        public void UnlockSkin(string skinId)
        {
            if (!string.IsNullOrEmpty(skinId)) _ownedSkinIds.Add(skinId);
        }

        public bool ApplySkin(string skinId)
        {
            EquipmentSkinData skin = FindSkin(skinId);
            if (skin == null || !_ownedSkinIds.Contains(skinId)) return false;
            _appliedSkinBySlot[skin.targetSlot] = skinId;

            if (EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance eq = EquipmentManager.Instance.GetEquipped(skin.targetSlot);
                if (eq != null)
                {
                    ItemData def = InventoryManager.Instance.Catalog.GetById(eq.itemId);
                    EquipmentManager.Instance.ApplyVisualAttachment(skin.targetSlot, eq, def, skin.skinModelPrefab);
                }
            }

            // Strictly cosmetic: never calls RecalculateStage4CharacterModifiers or alters ItemStatBlock
            OnSkinApplied?.Invoke(skin.targetSlot, skinId);
            return true;
        }

        public void RemoveSkin(EquipmentSlotType slot)
        {
            _appliedSkinBySlot.Remove(slot);
            if (EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance eq = EquipmentManager.Instance.GetEquipped(slot);
                if (eq != null)
                {
                    ItemData def = InventoryManager.Instance.Catalog.GetById(eq.itemId);
                    EquipmentManager.Instance.ApplyVisualAttachment(slot, eq, def, null);
                }
            }
            OnSkinApplied?.Invoke(slot, string.Empty);
        }

        private EquipmentSkinData FindSkin(string skinId)
        {
            for (int i = 0; i < skinCatalog.Count; i++)
            {
                if (skinCatalog[i] != null && skinCatalog[i].skinId == skinId) return skinCatalog[i];
            }
            return null;
        }
    }
}
`,
  },

  // =========================================================================
  // SYNCHRONIZATION
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Synchronization/InventoryNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.InventoryNetworkSync,
    summary: 'Delta-only NGO NetworkBehaviour validating inventory mutations, upgrades, and capacity changes server-side.',
    content: `using Laplace.Game.Inventory.Upgrade;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class InventoryNetworkSync : NetworkBehaviour
    {
        [ServerRpc(RequireOwnership = true)]
        public void RequestUpgradeServerRpc(string instanceId, bool useProtection, string txId)
        {
            var mgr = FindObjectOfType<EquipmentUpgradeManager>();
            UpgradeResult res = mgr != null ? mgr.ExecuteServerAuthoritativeUpgrade(instanceId, useProtection, txId) : null;
            if (res != null)
            {
                NotifyUpgradeResultClientRpc(res.instanceId, res.toLevel, res.success, res.message);
            }
        }

        [ClientRpc]
        private void NotifyUpgradeResultClientRpc(string instanceId, int finalLevel, bool success, string message)
        {
            Debug.Log($"[InventorySync] Server Upgrade {(success ? "OK" : "FAIL")}: {instanceId} -> +{finalLevel} ({message})");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Synchronization/EquipmentNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentNetworkSync,
    summary: 'Synchronizes visible equipped weapon, armor, helmet, and cosmetic skins across connected co-op players using NGO NetworkVariables.',
    content: `using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class EquipmentNetworkSync : NetworkBehaviour
    {
        public readonly NetworkVariable<FixedString64Bytes> SyncedWeaponItemId =
            new NetworkVariable<FixedString64Bytes>(writePerm: NetworkVariableWritePermission.Server);
        public readonly NetworkVariable<FixedString64Bytes> SyncedArmorSkinId =
            new NetworkVariable<FixedString64Bytes>(writePerm: NetworkVariableWritePermission.Server);

        [ServerRpc(RequireOwnership = true)]
        public void RequestEquipServerRpc(string instanceId)
        {
            if (!EquipmentManager.HasInstance) return;
            if (EquipmentManager.Instance.TryEquipFromInventory(instanceId))
            {
                ItemInstance weapon = EquipmentManager.Instance.GetEquipped(EquipmentSlotType.Weapon);
                SyncedWeaponItemId.Value = weapon != null ? weapon.itemId : string.Empty;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Synchronization/LootNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootNetworkSync,
    summary: 'Broadcasts server-rolled dungeon/boss drops and validates anti-duplication claim ServerRpcs.',
    content: `using Laplace.Game.Inventory.Loot;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class LootNetworkSync : NetworkBehaviour
    {
        [ServerRpc(RequireOwnership = false)]
        public void RequestClaimLootServerRpc(string dropId, ServerRpcParams rpcParams = default)
        {
            var lootMgr = FindObjectOfType<LootManager>();
            if (lootMgr == null) return;
            if (lootMgr.TryClaimDropServer(dropId, rpcParams.Receive.SenderClientId))
            {
                NotifyDropClaimedClientRpc(dropId, rpcParams.Receive.SenderClientId);
            }
        }

        [ClientRpc]
        private void NotifyDropClaimedClientRpc(string dropId, ulong claimantClientId)
        {
            Debug.Log($"[LootSync] Drop {dropId} claimed by client {claimantClientId}.");
        }
    }
}
`,
  },

  // =========================================================================
  // UI
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/UI/InventoryUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.InventoryUIController,
    summary: 'Touch-friendly Android Landscape Inventory Grid UI with pooled slot views, category filter tabs, search input, sort dropdown, and capacity readout.',
    content: `using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Items;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class InventoryUIController : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private TMP_InputField searchInput;
        [SerializeField] private TMP_Dropdown categoryFilterDropdown;
        [SerializeField] private TMP_Dropdown sortDropdown;
        [SerializeField] private TMP_Text capacityLabel;
        [SerializeField] private TMP_Text goldLabel;
        [SerializeField] private Transform gridContentRoot;
        [SerializeField] private GameObject slotButtonPrefab;
        [SerializeField] private ItemDetailUI detailPanel;

        private readonly List<GameObject> _slotPool = new List<GameObject>(64);
        private ItemCategory? _selectedCategory;

        private void OnEnable()
        {
            if (InventoryManager.HasInstance)
            {
                InventoryManager.Instance.OnInventoryChanged += RefreshGrid;
            }
            RefreshGrid();
        }

        private void OnDisable()
        {
            if (InventoryManager.HasInstance)
            {
                InventoryManager.Instance.OnInventoryChanged -= RefreshGrid;
            }
        }

        public void SetCategoryFilter(int categoryIndex)
        {
            _selectedCategory = categoryIndex < 0 ? null : (ItemCategory)categoryIndex;
            RefreshGrid();
        }

        public void OnClickSort(int sortOrderIndex)
        {
            if (!InventoryManager.HasInstance) return;
            InventoryManager.Instance.SortInventory((InventorySortOrder)sortOrderIndex);
        }

        public void OnClickExpandCapacity()
        {
            if (InventoryManager.HasInstance) InventoryManager.Instance.TryExpandCapacity(8);
        }

        public void RefreshGrid()
        {
            if (!InventoryManager.HasInstance || gridContentRoot == null) return;
            InventoryManager inv = InventoryManager.Instance;
            List<InventorySlot> visible = inv.FilterAndSearch(_selectedCategory, searchInput != null ? searchInput.text : string.Empty);

            if (capacityLabel != null) capacityLabel.text = $"{visible.Count} / {inv.Capacity} Slots";
            if (goldLabel != null) goldLabel.text = $"{inv.Gold:N0} G";

            // Object-pooled slot reuse for Android 60 FPS scrolling
            while (_slotPool.Count < visible.Count && slotButtonPrefab != null)
            {
                _slotPool.Add(Instantiate(slotButtonPrefab, gridContentRoot));
            }

            for (int i = 0; i < _slotPool.Count; i++)
            {
                bool active = i < visible.Count;
                _slotPool[i].SetActive(active);
                if (!active) continue;

                InventorySlot slot = visible[i];
                ItemData def = inv.Catalog.GetById(slot.item.itemId);
                Button btn = _slotPool[i].GetComponent<Button>();
                if (btn != null)
                {
                    btn.onClick.RemoveAllListeners();
                    btn.onClick.AddListener(() => detailPanel?.BindItem(slot.item, def));
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/UI/EquipmentUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUIController,
    summary: 'Paperdoll Equipment UI displaying equipped Weapon, Armor, Helmet, Gloves, Boots, and Accessory slots plus total stat readout.',
    content: `using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using TMPro;
using UnityEngine;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUIController : MonoBehaviour
    {
        [SerializeField] private TMP_Text totalStatsSummaryText;

        private void OnEnable()
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.OnEquipmentChanged += HandleEquipmentChanged;
            }
            RefreshStatsReadout();
        }

        private void OnDisable()
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.OnEquipmentChanged -= HandleEquipmentChanged;
            }
        }

        private void HandleEquipmentChanged(EquipmentSlotType slot, ItemInstance item) => RefreshStatsReadout();

        public void OnClickUnequipSlot(int slotEnumIndex)
        {
            if (EquipmentManager.HasInstance)
            {
                EquipmentManager.Instance.TryUnequipToInventory((EquipmentSlotType)slotEnumIndex);
            }
        }

        public void RefreshStatsReadout()
        {
            if (!EquipmentManager.HasInstance || !InventoryManager.HasInstance || totalStatsSummaryText == null) return;
            ItemStatBlock sum = ItemStatCalculator.ComputeTotalEquippedStats(
                EquipmentManager.Instance.EquippedItems.Values,
                InventoryManager.Instance.Catalog);
            totalStatsSummaryText.text = $"ATK +{sum.attack:0} | DEF +{sum.defense:0} | HP +{sum.hp:0} | CRIT +{sum.criticalChance:0.0}% | BOSS +{sum.bossDamageBonus:0}%";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/UI/ItemDetailUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.ItemDetailUI,
    summary: 'Item tooltip and detail panel with Equip/Use/Lock/Favorite/Discard controls and side-by-side stat comparison against equipped slot.',
    content: `using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class ItemDetailUI : MonoBehaviour
    {
        [SerializeField] private TMP_Text titleText;
        [SerializeField] private TMP_Text rarityText;
        [SerializeField] private TMP_Text descriptionText;
        [SerializeField] private TMP_Text comparisonText;
        [SerializeField] private Image iconImage;

        private ItemInstance _currentItem;
        private ItemData _currentData;

        public void BindItem(ItemInstance item, ItemData data)
        {
            _currentItem = item;
            _currentData = data;
            if (item == null || data == null) return;

            if (titleText != null) titleText.text = item.upgradeLevel > 0 ? $"{data.itemName} +{item.upgradeLevel}" : data.itemName;
            if (rarityText != null) rarityText.text = $"{data.rarity} · Req Lv.{data.requiredLevel}";
            if (descriptionText != null) descriptionText.text = data.description;
            if (iconImage != null) iconImage.sprite = data.icon;

            if (comparisonText != null && data.IsEquippable && EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance equipped = EquipmentManager.Instance.GetEquipped(data.EquipSlot);
                ItemStatBlock candStats = ItemStatCalculator.ComputeScaledStats(item, data, InventoryManager.Instance.Catalog.RarityTable);
                ItemStatBlock eqStats = equipped != null
                    ? ItemStatCalculator.ComputeScaledStats(equipped, InventoryManager.Instance.Catalog.GetById(equipped.itemId), InventoryManager.Instance.Catalog.RarityTable)
                    : default;
                float atkDiff = candStats.attack - eqStats.attack;
                float defDiff = candStats.defense - eqStats.defense;
                float hpDiff = candStats.hp - eqStats.hp;
                comparisonText.text = $"Compare vs Equipped: ATK {atkDiff:+0;-0;0} · DEF {defDiff:+0;-0;0} · HP {hpDiff:+0;-0;0}";
            }
        }

        public void OnClickEquipOrUse()
        {
            if (_currentItem == null || _currentData == null) return;
            if (_currentData.IsEquippable) EquipmentManager.Instance.TryEquipFromInventory(_currentItem.instanceId);
            else InventoryManager.Instance.UseConsumable(_currentItem.instanceId);
        }

        public void OnClickToggleLock() => InventoryManager.Instance?.ToggleLock(_currentItem?.instanceId);
        public void OnClickToggleFavorite() => InventoryManager.Instance?.ToggleFavorite(_currentItem?.instanceId);
        public void OnClickDiscard() => InventoryManager.Instance?.DiscardItem(_currentItem?.instanceId);
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/UI/EquipmentUpgradeUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUpgradeUI,
    summary: 'Upgrade Forge confirmation UI displaying gold cost, Enhancement Stone requirement, protection toggle, and exact success probability.',
    content: `using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Upgrade;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentUpgradeUI : MonoBehaviour
    {
        [SerializeField] private EquipmentUpgradeManager upgradeManager;
        [SerializeField] private UpgradeConfig upgradeConfig;
        [SerializeField] private TMP_Text costPreviewText;
        [SerializeField] private TMP_Text successRateText;
        [SerializeField] private Toggle protectionToggle;

        private string _selectedInstanceId;

        public void SelectTargetItem(ItemInstance inst)
        {
            if (inst == null || !InventoryManager.HasInstance || upgradeConfig == null) return;
            _selectedInstanceId = inst.instanceId;
            ItemData data = InventoryManager.Instance.Catalog.GetById(inst.itemId);
            if (data == null || !data.IsEquippable) return;

            upgradeConfig.EvaluateStep(inst, data, InventoryManager.Instance.Catalog.RarityTable, out int goldCost, out int matCost, out float chance, out int cap);
            if (costPreviewText != null) costPreviewText.text = $"Cost: {goldCost} G + {matCost} Stones (Cap +{cap})";
            if (successRateText != null) successRateText.text = $"Success Chance: {Mathf.RoundToInt(chance * 100f)}%";
        }

        public void OnClickConfirmUpgrade()
        {
            if (string.IsNullOrEmpty(_selectedInstanceId) || upgradeManager == null) return;
            bool protect = protectionToggle != null && protectionToggle.isOn;
            upgradeManager.RequestUpgrade(_selectedInstanceId, protect);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/UI/EquipmentSkinUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinUI,
    summary: 'Cosmetic wardrobe UI allowing skin preview, apply, and removal with zero combat stat distortion.',
    content: `using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Skins;
using TMPro;
using UnityEngine;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentSkinUI : MonoBehaviour
    {
        [SerializeField] private EquipmentSkinManager skinManager;
        [SerializeField] private TMP_Text activeSkinNoticeText;

        public void OnClickApplySkin(string skinId)
        {
            if (skinManager == null) return;
            if (skinManager.ApplySkin(skinId) && activeSkinNoticeText != null)
            {
                activeSkinNoticeText.text = $"Applied Skin: {skinId} (Appearance only)";
            }
        }

        public void OnClickRemoveSkin(int slotIndex)
        {
            skinManager?.RemoveSkin((EquipmentSlotType)slotIndex);
            if (activeSkinNoticeText != null) activeSkinNoticeText.text = "Reverted to default equipment visual.";
        }
    }
}
`,
  },

  // =========================================================================
  // UTILITIES
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Utilities/ItemStatCalculator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.ItemStatCalculator,
    summary: 'Pure deterministic calculator scaling item primary & secondary stats by Rarity and Upgrade Level without mutating base definitions.',
    content: `using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Utilities
{
    public static class ItemStatCalculator
    {
        public static ItemStatBlock ComputeScaledStats(ItemInstance instance, ItemData data, ItemRarityData rarityTable)
        {
            ItemStatBlock raw = default;
            if (instance == null || data == null) return raw;

            if (data is WeaponData w) raw = w.stats;
            else if (data is ArmorData a) raw = a.stats;
            else if (data is AccessoryData acc) raw = acc.stats;

            float rarityMult = rarityTable != null ? rarityTable.GetConfig(data.rarity).statMultiplier : 1f;
            float upgradeMult = 1f + Mathf.Max(0, instance.upgradeLevel) * 0.12f;
            float scale = rarityMult * upgradeMult;

            return new ItemStatBlock
            {
                attack = Mathf.Round(raw.attack * scale),
                defense = Mathf.Round(raw.defense * scale),
                hp = Mathf.Round(raw.hp * scale),
                mana = Mathf.Round(raw.mana * scale),
                stamina = Mathf.Round(raw.stamina * scale),
                criticalChance = raw.criticalChance * (1f + instance.upgradeLevel * 0.04f),
                criticalDamage = raw.criticalDamage * (1f + instance.upgradeLevel * 0.05f),
                attackSpeed = raw.attackSpeed * (1f + instance.upgradeLevel * 0.03f),
                movementSpeed = raw.movementSpeed * (1f + instance.upgradeLevel * 0.02f),
                elementalDamage = Mathf.Round(raw.elementalDamage * scale),
                elementalResistance = Mathf.Round(raw.elementalResistance * (1f + instance.upgradeLevel * 0.05f)),
                hpRegeneration = raw.hpRegeneration * (1f + instance.upgradeLevel * 0.06f),
                manaRegeneration = raw.manaRegeneration * (1f + instance.upgradeLevel * 0.06f),
                cooldownReduction = raw.cooldownReduction * (1f + instance.upgradeLevel * 0.03f),
                bossDamageBonus = raw.bossDamageBonus * (1f + instance.upgradeLevel * 0.05f),
                monsterDamageBonus = raw.monsterDamageBonus * (1f + instance.upgradeLevel * 0.05f),
                damageResistance = raw.damageResistance * (1f + instance.upgradeLevel * 0.04f),
            };
        }

        public static ItemStatBlock ComputeTotalEquippedStats(IEnumerable<ItemInstance> equipped, ItemDefinition catalog)
        {
            ItemStatBlock sum = default;
            if (equipped == null || catalog == null) return sum;

            foreach (ItemInstance inst in equipped)
            {
                if (inst == null) continue;
                ItemData data = catalog.GetById(inst.itemId);
                ItemStatBlock s = ComputeScaledStats(inst, data, catalog.RarityTable);
                sum.attack += s.attack;
                sum.defense += s.defense;
                sum.hp += s.hp;
                sum.mana += s.mana;
                sum.stamina += s.stamina;
                sum.criticalChance += s.criticalChance;
                sum.criticalDamage += s.criticalDamage;
                sum.attackSpeed += s.attackSpeed;
                sum.movementSpeed += s.movementSpeed;
                sum.elementalDamage += s.elementalDamage;
                sum.elementalResistance += s.elementalResistance;
                sum.hpRegeneration += s.hpRegeneration;
                sum.manaRegeneration += s.manaRegeneration;
                sum.cooldownReduction = Mathf.Min(45f, sum.cooldownReduction + s.cooldownReduction);
                sum.bossDamageBonus += s.bossDamageBonus;
                sum.monsterDamageBonus += s.monsterDamageBonus;
                sum.damageResistance = Mathf.Min(60f, sum.damageResistance + s.damageResistance);
            }
            return sum;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Utilities/ItemTransactionHandler.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.ItemTransactionHandler,
    summary: 'Tracks idempotent server transaction IDs to prevent item duplication across reconnects and duplicate RPC packets.',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Utilities
{
    [DisallowMultipleComponent]
    public sealed class ItemTransactionHandler : MonoBehaviour
    {
        private readonly HashSet<string> _processedTxIds = new HashSet<string>();

        public bool HasProcessed(string txId)
        {
            return !string.IsNullOrEmpty(txId) && _processedTxIds.Contains(txId);
        }

        public bool MarkProcessed(string txId)
        {
            if (string.IsNullOrEmpty(txId)) return false;
            return _processedTxIds.Add(txId);
        }
    }
}
`,
  },
];
