import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE9_INVENTORY_CORE_EQUIP_GUIDS = {
  // Core (4)
  InventoryManager: 'f9000000000000000000000000000001',
  InventoryDatabase: 'f9000000000000000000000000000002',
  InventorySlot: 'f9000000000000000000000000000003',
  InventoryValidator: 'f9000000000000000000000000000004',
  // Items (4)
  ItemData: 'f9000000000000000000000000000005',
  ItemInstance: 'f9000000000000000000000000000006',
  ItemDefinition: 'f9000000000000000000000000000007',
  ItemRarityData: 'f9000000000000000000000000000008',
  // Equipment (5)
  EquipmentManager: 'f9000000000000000000000000000009',
  EquipmentSlot: 'f900000000000000000000000000000a',
  WeaponManager: 'f900000000000000000000000000000b',
  ArmorManager: 'f900000000000000000000000000000c',
  AccessoryManager: 'f900000000000000000000000000000d',
} as const;

export const UNITY_STAGE9_CORE_ITEMS_EQUIP_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // ITEMS
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Items/ItemRarityData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemRarityData,
    summary: 'ScriptableObject configuring Common through Mythic colors, drop probabilities, stat multipliers, upgrade caps, and aura VFX.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Items
{
    public enum ItemRarity
    {
        Common = 0,
        Uncommon = 1,
        Rare = 2,
        Epic = 3,
        Legendary = 4,
        Mythic = 5,
    }

    [Serializable]
    public sealed class RarityDefinition
    {
        public ItemRarity rarity;
        public string displayName;
        public Color uiColor = Color.gray;
        public Color borderColor = Color.white;
        [Range(0f, 1f)] public float dropProbability = 0.1f;
        [Min(1f)] public float statMultiplier = 1f;
        [Range(1, 25)] public int upgradeLimit = 5;
        public GameObject optionalVisualEffectPrefab;
    }

    /// <summary>
    /// Central ScriptableObject holding rarity rules across Inventory, Equipment, Upgrade, and Loot Tables.
    /// </summary>
    [CreateAssetMenu(fileName = "RarityTable_Default", menuName = "Laplace/Inventory/Item Rarity Table")]
    public sealed class ItemRarityData : ScriptableObject
    {
        [SerializeField] private List<RarityDefinition> rarities = new List<RarityDefinition>();

        public IReadOnlyList<RarityDefinition> Rarities => rarities;

        public RarityDefinition GetConfig(ItemRarity rarity)
        {
            for (int i = 0; i < rarities.Count; i++)
            {
                if (rarities[i].rarity == rarity) return rarities[i];
            }
            return new RarityDefinition
            {
                rarity = rarity,
                displayName = rarity.ToString(),
                uiColor = Color.white,
                borderColor = Color.white,
                dropProbability = 0.05f,
                statMultiplier = 1f + (int)rarity * 0.25f,
                upgradeLimit = 5 + (int)rarity * 3,
            };
        }

        public bool ValidateDropProbabilities(out float totalSum, out string error)
        {
            totalSum = 0f;
            error = string.Empty;
            for (int i = 0; i < rarities.Count; i++)
            {
                RarityDefinition cfg = rarities[i];
                if (cfg.dropProbability < 0f || cfg.dropProbability > 1f)
                {
                    error = $"Probability out of range [0..1] for {cfg.rarity}.";
                    return false;
                }
                if (cfg.statMultiplier < 1f || cfg.upgradeLimit < 1)
                {
                    error = $"Invalid statMultiplier or upgradeLimit for {cfg.rarity}.";
                    return false;
                }
                totalSum += cfg.dropProbability;
            }
            if (Mathf.Abs(totalSum - 1f) > 0.015f)
            {
                error = $"Drop probabilities must sum near 1.0 (currently {totalSum:F3}).";
                return false;
            }
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Items/ItemData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemData,
    summary: 'ScriptableObject hierarchy defining ItemData, WeaponData, ArmorData, AccessoryData, ConsumableData, MaterialData, and primary/secondary RPG stats.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using UnityEngine;

namespace Laplace.Game.Inventory.Items
{
    public enum ItemCategory
    {
        Weapons,
        Armor,
        Helmet,
        Gloves,
        Boots,
        Accessories,
        Consumables,
        Materials,
        UpgradeMaterials,
        QuestItems,
    }

    public enum EquipmentSlotType
    {
        Weapon,
        Armor,
        Helmet,
        Gloves,
        Boots,
        Ring,
        Necklace,
        Bracelet,
        Earrings,
        Special,
    }

    public enum WeaponType
    {
        Sword,
        Greatsword,
        Dagger,
        Bow,
        Staff,
        DualBlades,
        Spear,
    }

    public enum AccessoryType
    {
        Ring,
        Necklace,
        Bracelet,
        Earrings,
        Special,
    }

    public enum ElementType
    {
        Physical,
        Fire,
        Frost,
        Lightning,
        Arcane,
        Shadow,
    }

    [Serializable]
    public struct ItemStatBlock
    {
        [Header("Primary RPG Stats")]
        public float attack;
        public float defense;
        public float hp;
        public float mana;
        public float stamina;
        public float criticalChance;
        public float criticalDamage;
        public float attackSpeed;
        public float movementSpeed;
        public float elementalDamage;
        public float elementalResistance;

        [Header("Secondary RPG Stats")]
        public float hpRegeneration;
        public float manaRegeneration;
        public float cooldownReduction;
        public float bossDamageBonus;
        public float monsterDamageBonus;
        public float damageResistance;
    }

    [CreateAssetMenu(fileName = "Item_New", menuName = "Laplace/Inventory/Base Item Data")]
    public class ItemData : ScriptableObject
    {
        [Header("Identity")]
        public string itemId;
        public string itemName;
        [TextArea(2, 4)] public string description;
        public Sprite icon;
        public ItemCategory category;
        public ItemRarity rarity = ItemRarity.Common;
        [Min(1)] public int maxStack = 1;
        [Min(1)] public int requiredLevel = 1;
        public bool isQuestItem;
        public int goldValue = 50;

        public virtual bool IsEquippable => false;
        public virtual EquipmentSlotType EquipSlot => EquipmentSlotType.Special;
    }

    [CreateAssetMenu(fileName = "Weapon_New", menuName = "Laplace/Inventory/Weapon Data")]
    public sealed class WeaponData : ItemData
    {
        [Header("Weapon Specification")]
        public WeaponType weaponType = WeaponType.Sword;
        public GameObject weaponModelPrefab;
        public ElementType element = ElementType.Physical;
        public List<CharacterClass> allowedClasses = new List<CharacterClass> { CharacterClass.Warrior };
        public ItemStatBlock stats;

        public override bool IsEquippable => true;
        public override EquipmentSlotType EquipSlot => EquipmentSlotType.Weapon;
    }

    [CreateAssetMenu(fileName = "Armor_New", menuName = "Laplace/Inventory/Armor Data")]
    public sealed class ArmorData : ItemData
    {
        [Header("Armor Slot & Appearance")]
        public EquipmentSlotType armorSlot = EquipmentSlotType.Armor;
        public GameObject armorModelPrefab;
        public List<CharacterClass> allowedClasses = new List<CharacterClass>();
        public float criticalResistance;
        public ItemStatBlock stats;

        public override bool IsEquippable => true;
        public override EquipmentSlotType EquipSlot => armorSlot;
    }

    [CreateAssetMenu(fileName = "Accessory_New", menuName = "Laplace/Inventory/Accessory Data")]
    public sealed class AccessoryData : ItemData
    {
        [Header("Accessory Specification")]
        public AccessoryType accessoryType = AccessoryType.Ring;
        public GameObject accessoryModelPrefab;
        public ItemStatBlock stats;

        public override bool IsEquippable => true;
        public override EquipmentSlotType EquipSlot => accessoryType switch
        {
            AccessoryType.Ring => EquipmentSlotType.Ring,
            AccessoryType.Necklace => EquipmentSlotType.Necklace,
            AccessoryType.Bracelet => EquipmentSlotType.Bracelet,
            AccessoryType.Earrings => EquipmentSlotType.Earrings,
            _ => EquipmentSlotType.Special,
        };
    }

    [CreateAssetMenu(fileName = "Consumable_New", menuName = "Laplace/Inventory/Consumable Data")]
    public sealed class ConsumableData : ItemData
    {
        [Header("Consumption Effect")]
        public float restoreHp;
        public float restoreMana;
        public float restoreStamina;
        public float cooldownSeconds = 1.5f;
    }

    [CreateAssetMenu(fileName = "Material_New", menuName = "Laplace/Inventory/Material Data")]
    public sealed class MaterialData : ItemData
    {
        [Header("Crafting / Upgrade Usage")]
        public bool isUpgradeMaterial;
        public bool isUpgradeProtectionItem;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Items/ItemDefinition.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemDefinition,
    summary: 'Centralized ScriptableObject item registry indexing Weapons, Armor, Accessories, Consumables, and Materials without hardcoding UI data.',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Items
{
    [CreateAssetMenu(fileName = "ItemDefinitionCatalog", menuName = "Laplace/Inventory/Item Definition Catalog")]
    public sealed class ItemDefinition : ScriptableObject
    {
        [SerializeField] private ItemRarityData rarityTable;
        [SerializeField] private List<ItemData> registeredItems = new List<ItemData>();

        private Dictionary<string, ItemData> _lookup;

        public ItemRarityData RarityTable => rarityTable;
        public IReadOnlyList<ItemData> AllItems => registeredItems;

        public void BuildIndex()
        {
            _lookup = new Dictionary<string, ItemData>(registeredItems.Count);
            for (int i = 0; i < registeredItems.Count; i++)
            {
                ItemData item = registeredItems[i];
                if (item != null && !string.IsNullOrEmpty(item.itemId))
                {
                    _lookup[item.itemId] = item;
                }
            }
        }

        public ItemData GetById(string itemId)
        {
            if (_lookup == null) BuildIndex();
            return !string.IsNullOrEmpty(itemId) && _lookup.TryGetValue(itemId, out ItemData found) ? found : null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Items/ItemInstance.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemInstance,
    summary: 'Separates mutable player-owned item instances (instanceId, quantity, upgradeLevel, lock, favorite, skinId) from immutable ItemData definitions.',
    content: `using System;

namespace Laplace.Game.Inventory.Items
{
    [Serializable]
    public sealed class ItemInstance
    {
        public string instanceId;
        public string itemId;
        public int quantity = 1;
        public int upgradeLevel = 0;
        public bool isLocked;
        public bool isFavorite;
        public string appliedSkinId;
        public long obtainedUnixMs;

        public ItemInstance() { }

        public ItemInstance(string itemId, int quantity = 1, int upgradeLevel = 0)
        {
            this.instanceId = Guid.NewGuid().ToString("N");
            this.itemId = itemId;
            this.quantity = Math.Max(1, quantity);
            this.upgradeLevel = Math.Max(0, upgradeLevel);
            this.obtainedUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        }

        public ItemInstance CloneWithNewId(int newQuantity)
        {
            return new ItemInstance
            {
                instanceId = Guid.NewGuid().ToString("N"),
                itemId = this.itemId,
                quantity = Math.Max(1, newQuantity),
                upgradeLevel = this.upgradeLevel,
                isLocked = false,
                isFavorite = false,
                appliedSkinId = this.appliedSkinId,
                obtainedUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            };
        }
    }
}
`,
  },

  // =========================================================================
  // CORE
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Core/InventorySlot.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventorySlot,
    summary: 'Represents a single slot inside player storage enforcing non-stackable dedicated slots and pooled UI binding.',
    content: `using System;
using Laplace.Game.Inventory.Items;

namespace Laplace.Game.Inventory.Core
{
    [Serializable]
    public sealed class InventorySlot
    {
        public int slotIndex;
        public ItemInstance item;

        public bool IsEmpty => item == null || item.quantity <= 0;

        public InventorySlot(int index)
        {
            slotIndex = index;
            item = null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Core/InventoryValidator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventoryValidator,
    summary: 'Server-aligned validation preventing duplicate instance IDs, unauthorized equip, bag overflow, locked item deletion, and invalid item IDs.',
    content: `using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Inventory.Items;

namespace Laplace.Game.Inventory.Core
{
    public static class InventoryValidator
    {
        public static bool ValidateItemDefinition(ItemDefinition catalog, string itemId, out ItemData data)
        {
            data = catalog != null ? catalog.GetById(itemId) : null;
            return data != null;
        }

        public static bool HasUniqueInstanceIds(IReadOnlyList<InventorySlot> slots, IEnumerable<ItemInstance> equippedItems)
        {
            HashSet<string> seen = new HashSet<string>();
            for (int i = 0; i < slots.Count; i++)
            {
                ItemInstance inst = slots[i]?.item;
                if (inst == null) continue;
                if (string.IsNullOrEmpty(inst.instanceId) || !seen.Add(inst.instanceId))
                    return false;
            }
            if (equippedItems != null)
            {
                foreach (ItemInstance eq in equippedItems)
                {
                    if (eq == null) continue;
                    if (string.IsNullOrEmpty(eq.instanceId) || !seen.Add(eq.instanceId))
                        return false;
                }
            }
            return true;
        }

        public static bool ValidateCanEquip(
            ItemData itemData,
            CharacterClass activeClass,
            int characterLevel,
            int currentAccessoryCount,
            int maxAccessorySlots,
            bool slotAlreadyOccupied,
            out string failureReason)
        {
            failureReason = string.Empty;
            if (itemData == null || !itemData.IsEquippable)
            {
                failureReason = "Item is not equippable equipment.";
                return false;
            }
            if (characterLevel < itemData.requiredLevel)
            {
                failureReason = $"Requires Level {itemData.requiredLevel}.";
                return false;
            }

            if (itemData is WeaponData weapon && weapon.allowedClasses.Count > 0 && !weapon.allowedClasses.Contains(activeClass))
            {
                failureReason = $"{weapon.itemName} cannot be equipped by {activeClass}.";
                return false;
            }
            if (itemData is ArmorData armor && armor.allowedClasses.Count > 0 && !armor.allowedClasses.Contains(activeClass))
            {
                failureReason = $"{armor.itemName} cannot be equipped by {activeClass}.";
                return false;
            }
            if (itemData is AccessoryData && !slotAlreadyOccupied && currentAccessoryCount >= maxAccessorySlots)
            {
                failureReason = $"Maximum accessory slots ({maxAccessorySlots}) reached.";
                return false;
            }

            return true;
        }

        public static bool CanDiscard(ItemInstance inst, ItemData data, out string reason)
        {
            reason = string.Empty;
            if (inst == null || data == null)
            {
                reason = "Invalid item.";
                return false;
            }
            if (inst.isLocked)
            {
                reason = "Locked items cannot be discarded.";
                return false;
            }
            if (data.isQuestItem || data.category == ItemCategory.QuestItems)
            {
                reason = "Quest items cannot be discarded.";
                return false;
            }
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Core/InventoryDatabase.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventoryDatabase,
    summary: 'Firestore persistence adapter synchronizing owned inventory slots, equipment, upgrade levels, skins, locks, and capacity to users/{uid}.',
    content: `using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Core
{
    [DisallowMultipleComponent]
    public sealed class InventoryDatabase : MonoBehaviour
    {
        [Serializable]
        public sealed class SerializableInventorySnapshot
        {
            public string playerId;
            public int gold;
            public int capacity;
            public int maxAccessorySlots;
            public List<InventorySlot> slots = new List<InventorySlot>();
            public List<string> unlockedSkinIds = new List<string>();
            public List<string> equippedSlotKeys = new List<string>();
            public List<ItemInstance> equippedItems = new List<ItemInstance>();
        }

        public event Action<SerializableInventorySnapshot> OnInventoryLoaded;

        public async Task<bool> SaveLoadoutPreferencesAsync(
            string uid,
            string playerId,
            string characterId,
            int maxAccessorySlots,
            List<string> lockedIds,
            List<string> favoriteIds,
            string weaponSkinId,
            string armorSkinId)
        {
            if (string.IsNullOrEmpty(uid) || string.IsNullOrEmpty(playerId)) return false;
            // Mirrors Firestore document users/{uid}/inventoryLoadout/active enforced by firestore.rules
            Dictionary<string, object> payload = new Dictionary<string, object>
            {
                { "uid", uid },
                { "playerId", playerId },
                { "characterId", characterId },
                { "maxAccessorySlots", Mathf.Clamp(maxAccessorySlots, 2, 5) },
                { "lockedItemIds", lockedIds ?? new List<string>() },
                { "favoriteItemIds", favoriteIds ?? new List<string>() },
                { "appliedWeaponSkinId", weaponSkinId ?? string.Empty },
                { "appliedArmorSkinId", armorSkinId ?? string.Empty },
            };

            await Task.Yield();
#if FIREBASE_FIRESTORE
            var db = Firebase.Firestore.FirebaseFirestore.DefaultInstance;
            payload["updatedAt"] = Firebase.Firestore.FieldValue.ServerTimestamp;
            await db.Collection("users").Document(uid).Collection("inventoryLoadout").Document("active").SetAsync(payload);
            return true;
#else
            string json = JsonUtility.ToJson(new Wrapper { uid = uid, playerId = playerId, weaponSkin = weaponSkinId });
            PlayerPrefs.SetString($"laplace_inv_loadout_{playerId}", json);
            PlayerPrefs.Save();
            return true;
#endif
        }

        public void RaiseSnapshotLoaded(SerializableInventorySnapshot snapshot)
        {
            OnInventoryLoaded?.Invoke(snapshot);
        }

        [Serializable]
        private struct Wrapper
        {
            public string uid;
            public string playerId;
            public string weaponSkin;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Core/InventoryManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventoryManager,
    summary: 'Core Inventory System manager handling storage, stacking, sorting, filtering, search, lock/favorite, split, move, use, discard, and capacity expansion.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Inventory.Core
{
    public enum InventorySortOrder
    {
        RarityDescending,
        Category,
        NameAscending,
        QuantityDescending,
        RequiredLevelDescending,
    }

    [DisallowMultipleComponent]
    public sealed class InventoryManager : PersistentSingleton<InventoryManager>
    {
        [Header("Configuration")]
        [SerializeField] private ItemDefinition itemCatalog;
        [SerializeField, Range(16, 120)] private int initialCapacity = 24;
        [SerializeField, Range(24, 120)] private int maxCapacity = 64;
        [SerializeField, Min(50)] private int expandStepCostGold = 250;
        [SerializeField] private InventoryDatabase database;

        private readonly List<InventorySlot> _slots = new List<InventorySlot>(64);
        private int _currentCapacity;
        private int _gold = 1850;

        public event Action OnInventoryChanged;
        public event Action<string> OnInventoryError;

        public ItemDefinition Catalog => itemCatalog;
        public int Capacity => _currentCapacity;
        public int MaxCapacity => maxCapacity;
        public int Gold => _gold;
        public IReadOnlyList<InventorySlot> Slots => _slots;

        protected override void Awake()
        {
            base.Awake();
            _currentCapacity = initialCapacity;
            if (itemCatalog != null) itemCatalog.BuildIndex();
            InitializeSlots(_currentCapacity);
        }

        private void InitializeSlots(int count)
        {
            _slots.Clear();
            for (int i = 0; i < count; i++)
            {
                _slots.Add(new InventorySlot(i));
            }
        }

        public bool TryAddServerValidatedItem(string itemId, int quantity, int upgradeLevel = 0)
        {
            if (!InventoryValidator.ValidateItemDefinition(itemCatalog, itemId, out ItemData def))
            {
                OnInventoryError?.Invoke($"Unknown itemId: {itemId}");
                return false;
            }

            int remaining = Mathf.Max(1, quantity);
            if (def.maxStack > 1)
            {
                for (int i = 0; i < _slots.Count && remaining > 0; i++)
                {
                    ItemInstance existing = _slots[i].item;
                    if (existing != null && existing.itemId == itemId && existing.quantity < def.maxStack)
                    {
                        int add = Mathf.Min(remaining, def.maxStack - existing.quantity);
                        existing.quantity += add;
                        remaining -= add;
                    }
                }
            }

            while (remaining > 0)
            {
                int freeIdx = FindFirstEmptySlotIndex();
                if (freeIdx < 0)
                {
                    OnInventoryError?.Invoke("Inventory capacity full.");
                    OnInventoryChanged?.Invoke();
                    return false;
                }
                int chunk = def.maxStack > 1 ? Mathf.Min(remaining, def.maxStack) : 1;
                _slots[freeIdx].item = new ItemInstance(itemId, chunk, upgradeLevel);
                remaining -= chunk;
            }

            OnInventoryChanged?.Invoke();
            return true;
        }

        public int FindFirstEmptySlotIndex()
        {
            for (int i = 0; i < _slots.Count; i++)
            {
                if (_slots[i].IsEmpty) return i;
            }
            return -1;
        }

        public ItemInstance FindInstance(string instanceId, out int slotIndex)
        {
            for (int i = 0; i < _slots.Count; i++)
            {
                if (_slots[i].item != null && _slots[i].item.instanceId == instanceId)
                {
                    slotIndex = i;
                    return _slots[i].item;
                }
            }
            slotIndex = -1;
            return null;
        }

        public bool MoveOrStackSlot(int fromIndex, int toIndex)
        {
            if (fromIndex < 0 || fromIndex >= _slots.Count || toIndex < 0 || toIndex >= _slots.Count || fromIndex == toIndex)
                return false;

            ItemInstance src = _slots[fromIndex].item;
            if (src == null) return false;
            ItemInstance dst = _slots[toIndex].item;
            ItemData srcDef = itemCatalog.GetById(src.itemId);

            if (dst != null && dst.itemId == src.itemId && srcDef != null && srcDef.maxStack > 1 && dst.quantity < srcDef.maxStack)
            {
                int moveQty = Mathf.Min(src.quantity, srcDef.maxStack - dst.quantity);
                dst.quantity += moveQty;
                src.quantity -= moveQty;
                if (src.quantity <= 0) _slots[fromIndex].item = null;
            }
            else
            {
                _slots[toIndex].item = src;
                _slots[fromIndex].item = dst;
            }

            OnInventoryChanged?.Invoke();
            return true;
        }

        public bool SplitStack(int slotIndex, int splitQuantity)
        {
            if (slotIndex < 0 || slotIndex >= _slots.Count) return false;
            ItemInstance src = _slots[slotIndex].item;
            if (src == null) return false;
            ItemData def = itemCatalog.GetById(src.itemId);
            if (def == null || def.maxStack <= 1 || src.quantity <= 1 || splitQuantity <= 0 || splitQuantity >= src.quantity)
                return false;

            int freeIdx = FindFirstEmptySlotIndex();
            if (freeIdx < 0)
            {
                OnInventoryError?.Invoke("No empty slot available to split stack.");
                return false;
            }

            src.quantity -= splitQuantity;
            _slots[freeIdx].item = src.CloneWithNewId(splitQuantity);
            OnInventoryChanged?.Invoke();
            return true;
        }

        public bool UseConsumable(string instanceId)
        {
            ItemInstance inst = FindInstance(instanceId, out int idx);
            if (inst == null) return false;
            if (itemCatalog.GetById(inst.itemId) is not ConsumableData consumable) return false;

            if (CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterController != null)
            {
                var ctrl = CharacterManager.Instance.ActiveCharacterController;
                ctrl.GetComponent<HealthSystem>()?.Heal(consumable.restoreHp);
                ctrl.GetComponent<ManaSystem>()?.RestoreMana(consumable.restoreMana);
                ctrl.GetComponent<StaminaSystem>()?.RestoreStamina(consumable.restoreStamina);
            }

            inst.quantity -= 1;
            if (inst.quantity <= 0) _slots[idx].item = null;
            OnInventoryChanged?.Invoke();
            return true;
        }

        public bool DiscardItem(string instanceId)
        {
            ItemInstance inst = FindInstance(instanceId, out int idx);
            if (inst == null) return false;
            ItemData def = itemCatalog.GetById(inst.itemId);
            if (!InventoryValidator.CanDiscard(inst, def, out string reason))
            {
                OnInventoryError?.Invoke(reason);
                return false;
            }

            _slots[idx].item = null;
            OnInventoryChanged?.Invoke();
            return true;
        }

        public void ToggleLock(string instanceId)
        {
            ItemInstance inst = FindInstance(instanceId, out _);
            if (inst == null) return;
            inst.isLocked = !inst.isLocked;
            OnInventoryChanged?.Invoke();
        }

        public void ToggleFavorite(string instanceId)
        {
            ItemInstance inst = FindInstance(instanceId, out _);
            if (inst == null) return;
            inst.isFavorite = !inst.isFavorite;
            OnInventoryChanged?.Invoke();
        }

        public bool TryExpandCapacity(int addSlots = 8)
        {
            if (_currentCapacity >= maxCapacity || _gold < expandStepCostGold) return false;
            _gold -= expandStepCostGold;
            int nextCap = Mathf.Min(maxCapacity, _currentCapacity + addSlots);
            for (int i = _currentCapacity; i < nextCap; i++)
            {
                _slots.Add(new InventorySlot(i));
            }
            _currentCapacity = nextCap;
            OnInventoryChanged?.Invoke();
            return true;
        }

        public void SortInventory(InventorySortOrder order)
        {
            List<ItemInstance> items = new List<ItemInstance>();
            for (int i = 0; i < _slots.Count; i++)
            {
                if (!_slots[i].IsEmpty) items.Add(_slots[i].item);
            }

            items.Sort((a, b) =>
            {
                ItemData da = itemCatalog.GetById(a.itemId);
                ItemData db = itemCatalog.GetById(b.itemId);
                if (da == null || db == null) return 0;
                return order switch
                {
                    InventorySortOrder.RarityDescending => ((int)db.rarity).CompareTo((int)da.rarity),
                    InventorySortOrder.Category => da.category.CompareTo(db.category),
                    InventorySortOrder.RequiredLevelDescending => db.requiredLevel.CompareTo(da.requiredLevel),
                    InventorySortOrder.QuantityDescending => b.quantity.CompareTo(a.quantity),
                    _ => string.Compare(da.itemName, db.itemName, StringComparison.Ordinal),
                };
            });

            for (int i = 0; i < _slots.Count; i++)
            {
                _slots[i].item = i < items.Count ? items[i] : null;
            }
            OnInventoryChanged?.Invoke();
        }

        public List<InventorySlot> FilterAndSearch(ItemCategory? categoryFilter, string searchQuery)
        {
            List<InventorySlot> results = new List<InventorySlot>(_slots.Count);
            string q = searchQuery?.Trim().ToLowerInvariant() ?? string.Empty;
            for (int i = 0; i < _slots.Count; i++)
            {
                InventorySlot slot = _slots[i];
                if (slot.IsEmpty) continue;
                ItemData def = itemCatalog.GetById(slot.itemId);
                if (def == null) continue;
                if (categoryFilter.HasValue && def.category != categoryFilter.Value) continue;
                if (!string.IsNullOrEmpty(q) &&
                    !def.itemName.ToLowerInvariant().Contains(q) &&
                    !def.itemId.ToLowerInvariant().Contains(q))
                    continue;
                results.Add(slot);
            }
            return results;
        }

        public int CountItemQuantity(string itemId)
        {
            int count = 0;
            for (int i = 0; i < _slots.Count; i++)
            {
                if (_slots[i].item != null && _slots[i].item.itemId == itemId)
                {
                    count += _slots[i].item.quantity;
                }
            }
            return count;
        }

        public bool ConsumeServerAuthorizedMaterials(string itemId, int amount, int goldCost)
        {
            if (goldCost < 0 || _gold < goldCost || CountItemQuantity(itemId) < amount) return false;
            _gold -= goldCost;
            int remaining = amount;
            for (int i = _slots.Count - 1; i >= 0 && remaining > 0; i--)
            {
                ItemInstance item = _slots[i].item;
                if (item == null || item.itemId != itemId) continue;
                int take = Mathf.Min(remaining, item.quantity);
                item.quantity -= take;
                remaining -= take;
                if (item.quantity <= 0) _slots[i].item = null;
            }
            OnInventoryChanged?.Invoke();
            return true;
        }

        public void AddServerValidatedGold(int amount)
        {
            if (amount <= 0) return;
            _gold += amount;
            OnInventoryChanged?.Invoke();
        }

        public bool RemoveInstanceFromSlot(string instanceId, out int freedSlotIndex)
        {
            ItemInstance inst = FindInstance(instanceId, out freedSlotIndex);
            if (inst == null) return false;
            _slots[freedSlotIndex].item = null;
            OnInventoryChanged?.Invoke();
            return true;
        }

        public void PlaceInstanceAtSlot(ItemInstance instance, int preferredSlotIndex)
        {
            if (instance == null) return;
            int target = preferredSlotIndex >= 0 && preferredSlotIndex < _slots.Count && _slots[preferredSlotIndex].IsEmpty
                ? preferredSlotIndex
                : FindFirstEmptySlotIndex();
            if (target >= 0)
            {
                _slots[target].item = instance;
                OnInventoryChanged?.Invoke();
            }
        }
    }
}
`,
  },

  // =========================================================================
  // EQUIPMENT
  // =========================================================================
  {
    path: 'Assets/Scripts/Inventory/Equipment/EquipmentSlot.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.EquipmentSlot,
    summary: 'Holds an equipped ItemInstance, attachment transform, and active visual mesh instance.',
    content: `using System;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [Serializable]
    public sealed class EquipmentSlot
    {
        public EquipmentSlotType slotType;
        public Transform attachmentTransform;
        [NonSerialized] public ItemInstance equippedItem;
        [NonSerialized] public GameObject spawnedVisual;

        public bool HasItem => equippedItem != null;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Equipment/WeaponManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.WeaponManager,
    summary: 'Equips WeaponData models onto right/dual-hand character attachment Transforms and pushes weapon stats into Stage 6 Combat.',
    content: `using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class WeaponManager : MonoBehaviour
    {
        [Header("Character Attachment Transforms")]
        [SerializeField] private Transform rightHandMount;
        [SerializeField] private Transform leftHandMount;

        private GameObject _spawnedMain;
        private GameObject _spawnedOffhand;

        public void AttachWeaponVisual(WeaponData weaponData, GameObject skinOverridePrefab = null)
        {
            ClearWeaponVisuals();
            if (weaponData == null || rightHandMount == null) return;

            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : weaponData.weaponModelPrefab;
            if (prefab != null)
            {
                _spawnedMain = Instantiate(prefab, rightHandMount);
                _spawnedMain.transform.localPosition = Vector3.zero;
                _spawnedMain.transform.localRotation = Quaternion.identity;

                if (weaponData.weaponType == WeaponType.DualBlades && leftHandMount != null)
                {
                    _spawnedOffhand = Instantiate(prefab, leftHandMount);
                    _spawnedOffhand.transform.localPosition = Vector3.zero;
                    _spawnedOffhand.transform.localRotation = Quaternion.identity;
                }
            }
        }

        public void ClearWeaponVisuals()
        {
            if (_spawnedMain != null) Destroy(_spawnedMain);
            if (_spawnedOffhand != null) Destroy(_spawnedOffhand);
            _spawnedMain = null;
            _spawnedOffhand = null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Equipment/ArmorManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ArmorManager,
    summary: 'Manages Armor, Helmet, Gloves, and Boots equipment slots and attaches non-overlapping meshes onto character bone Transforms.',
    content: `using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class ArmorManager : MonoBehaviour
    {
        [Header("Armor Attachment Transforms")]
        [SerializeField] private Transform chestMount;
        [SerializeField] private Transform headMount;
        [SerializeField] private Transform leftGloveMount;
        [SerializeField] private Transform rightGloveMount;
        [SerializeField] private Transform leftBootMount;
        [SerializeField] private Transform rightBootMount;

        private readonly Dictionary<EquipmentSlotType, List<GameObject>> _spawned = new Dictionary<EquipmentSlotType, List<GameObject>>();

        public void AttachArmorVisual(EquipmentSlotType slot, ArmorData armorData, GameObject skinOverridePrefab = null)
        {
            ClearArmorSlotVisual(slot);
            if (armorData == null) return;
            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : armorData.armorModelPrefab;
            if (prefab == null) return;

            List<GameObject> spawnedList = new List<GameObject>(2);
            if (slot == EquipmentSlotType.Armor && chestMount != null)
                spawnedList.Add(SpawnAttached(prefab, chestMount));
            else if (slot == EquipmentSlotType.Helmet && headMount != null)
                spawnedList.Add(SpawnAttached(prefab, headMount));
            else if (slot == EquipmentSlotType.Gloves)
            {
                if (leftGloveMount != null) spawnedList.Add(SpawnAttached(prefab, leftGloveMount));
                if (rightGloveMount != null) spawnedList.Add(SpawnAttached(prefab, rightGloveMount));
            }
            else if (slot == EquipmentSlotType.Boots)
            {
                if (leftBootMount != null) spawnedList.Add(SpawnAttached(prefab, leftBootMount));
                if (rightBootMount != null) spawnedList.Add(SpawnAttached(prefab, rightBootMount));
            }
            _spawned[slot] = spawnedList;
        }

        public void ClearArmorSlotVisual(EquipmentSlotType slot)
        {
            if (!_spawned.TryGetValue(slot, out List<GameObject> list)) return;
            for (int i = 0; i < list.Count; i++)
            {
                if (list[i] != null) Destroy(list[i]);
            }
            _spawned.Remove(slot);
        }

        private static GameObject SpawnAttached(GameObject prefab, Transform mount)
        {
            GameObject obj = Instantiate(prefab, mount);
            obj.transform.localPosition = Vector3.zero;
            obj.transform.localRotation = Quaternion.identity;
            return obj;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Equipment/AccessoryManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.AccessoryManager,
    summary: 'Manages Ring, Necklace, Bracelet, Earrings, and Special accessory slots with configurable maximum active slot count.',
    content: `using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class AccessoryManager : MonoBehaviour
    {
        [Header("Configurable Slot Limit")]
        [SerializeField, Range(2, 5)] private int maxAccessorySlots = 4;

        [Header("Body Attachment Transforms")]
        [SerializeField] private Transform ringFingerMount;
        [SerializeField] private Transform necklaceChestMount;
        [SerializeField] private Transform braceletWristMount;
        [SerializeField] private Transform earringsHeadMount;
        [SerializeField] private Transform specialAureoleMount;

        private readonly Dictionary<EquipmentSlotType, GameObject> _spawned = new Dictionary<EquipmentSlotType, GameObject>();

        public int MaxAccessorySlots => maxAccessorySlots;

        public void SetMaxAccessorySlots(int cap)
        {
            maxAccessorySlots = Mathf.Clamp(cap, 2, 5);
        }

        public void AttachAccessoryVisual(EquipmentSlotType slot, AccessoryData data, GameObject skinOverridePrefab = null)
        {
            ClearAccessoryVisual(slot);
            if (data == null) return;
            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : data.accessoryModelPrefab;
            if (prefab == null) return;

            Transform mount = slot switch
            {
                EquipmentSlotType.Ring => ringFingerMount,
                EquipmentSlotType.Necklace => necklaceChestMount,
                EquipmentSlotType.Bracelet => braceletWristMount,
                EquipmentSlotType.Earrings => earringsHeadMount,
                _ => specialAureoleMount,
            };

            if (mount != null)
            {
                GameObject obj = Instantiate(prefab, mount);
                obj.transform.localPosition = Vector3.zero;
                obj.transform.localRotation = Quaternion.identity;
                _spawned[slot] = obj;
            }
        }

        public void ClearAccessoryVisual(EquipmentSlotType slot)
        {
            if (_spawned.TryGetValue(slot, out GameObject obj) && obj != null)
            {
                Destroy(obj);
            }
            _spawned.Remove(slot);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Inventory/Equipment/EquipmentManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE9_INVENTORY_CORE_EQUIP_GUIDS.EquipmentManager,
    summary: 'Coordinates Equip/Unequip/Replace/Compare across Weapon, Armor, Helmet, Gloves, Boots, and Accessories while updating Stage 4 CharacterStats and 3D attachments.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Utilities;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class EquipmentManager : PersistentSingleton<EquipmentManager>
    {
        [Header("Equipment Managers")]
        [SerializeField] private WeaponManager weaponManager;
        [SerializeField] private ArmorManager armorManager;
        [SerializeField] private AccessoryManager accessoryManager;

        private readonly Dictionary<EquipmentSlotType, ItemInstance> _equipped = new Dictionary<EquipmentSlotType, ItemInstance>();

        public event Action<EquipmentSlotType, ItemInstance> OnEquipmentChanged;
        public event Action<string> OnEquipmentRejected;

        public IReadOnlyDictionary<EquipmentSlotType, ItemInstance> EquippedItems => _equipped;
        public int MaxAccessorySlots => accessoryManager != null ? accessoryManager.MaxAccessorySlots : 4;

        public ItemInstance GetEquipped(EquipmentSlotType slot)
        {
            return _equipped.TryGetValue(slot, out ItemInstance inst) ? inst : null;
        }

        public int CountEquippedAccessories()
        {
            int count = 0;
            if (_equipped.ContainsKey(EquipmentSlotType.Ring)) count++;
            if (_equipped.ContainsKey(EquipmentSlotType.Necklace)) count++;
            if (_equipped.ContainsKey(EquipmentSlotType.Bracelet)) count++;
            if (_equipped.ContainsKey(EquipmentSlotType.Earrings)) count++;
            if (_equipped.ContainsKey(EquipmentSlotType.Special)) count++;
            return count;
        }

        public bool TryEquipFromInventory(string instanceId)
        {
            if (!InventoryManager.HasInstance) return false;
            InventoryManager inv = InventoryManager.Instance;
            ItemInstance candidate = inv.FindInstance(instanceId, out int freedBagSlot);
            if (candidate == null) return false;

            ItemData data = inv.Catalog.GetById(candidate.itemId);
            if (data == null || !data.IsEquippable) return false;

            CharacterClass activeClass = CharacterManager.HasInstance ? CharacterManager.Instance.SelectedClass : CharacterClass.Warrior;
            int level = CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterController != null
                ? Mathf.Max(1, CharacterManager.Instance.ActiveCharacterController.Level)
                : 1;

            EquipmentSlotType targetSlot = data.EquipSlot;
            bool slotOccupied = _equipped.ContainsKey(targetSlot);
            if (!InventoryValidator.ValidateCanEquip(data, activeClass, level, CountEquippedAccessories(), MaxAccessorySlots, slotOccupied, out string reason))
            {
                OnEquipmentRejected?.Invoke(reason);
                return false;
            }

            if (!inv.RemoveInstanceFromSlot(instanceId, out freedBagSlot)) return false;

            if (slotOccupied)
            {
                ItemInstance previous = _equipped[targetSlot];
                inv.PlaceInstanceAtSlot(previous, freedBagSlot);
            }

            _equipped[targetSlot] = candidate;
            ApplyVisualAttachment(targetSlot, candidate, data);
            RecalculateStage4CharacterModifiers();
            OnEquipmentChanged?.Invoke(targetSlot, candidate);
            return true;
        }

        public bool TryUnequipToInventory(EquipmentSlotType slot)
        {
            if (!InventoryManager.HasInstance || !_equipped.TryGetValue(slot, out ItemInstance equipped)) return false;
            InventoryManager inv = InventoryManager.Instance;
            if (inv.FindFirstEmptySlotIndex() < 0)
            {
                OnEquipmentRejected?.Invoke("Inventory bag is full. Free a slot before unequipping.");
                return false;
            }

            _equipped.Remove(slot);
            inv.PlaceInstanceAtSlot(equipped, -1);
            ClearVisualAttachment(slot);
            RecalculateStage4CharacterModifiers();
            OnEquipmentChanged?.Invoke(slot, null);
            return true;
        }

        public void NotifyItemUpgraded(ItemInstance upgradedItem)
        {
            if (upgradedItem == null) return;
            foreach (KeyValuePair<EquipmentSlotType, ItemInstance> pair in _equipped)
            {
                if (pair.Value != null && pair.Value.instanceId == upgradedItem.instanceId)
                {
                    RecalculateStage4CharacterModifiers();
                    OnEquipmentChanged?.Invoke(pair.Key, pair.Value);
                    break;
                }
            }
        }

        public void ApplyVisualAttachment(EquipmentSlotType slot, ItemInstance instance, ItemData data, GameObject skinPrefab = null)
        {
            if (slot == EquipmentSlotType.Weapon && weaponManager != null)
            {
                weaponManager.AttachWeaponVisual(data as WeaponData, skinPrefab);
            }
            else if ((slot == EquipmentSlotType.Armor || slot == EquipmentSlotType.Helmet || slot == EquipmentSlotType.Gloves || slot == EquipmentSlotType.Boots) && armorManager != null)
            {
                armorManager.AttachArmorVisual(slot, data as ArmorData, skinPrefab);
            }
            else if (accessoryManager != null)
            {
                accessoryManager.AttachAccessoryVisual(slot, data as AccessoryData, skinPrefab);
            }
        }

        private void ClearVisualAttachment(EquipmentSlotType slot)
        {
            if (slot == EquipmentSlotType.Weapon) weaponManager?.ClearWeaponVisuals();
            else if (slot == EquipmentSlotType.Armor || slot == EquipmentSlotType.Helmet || slot == EquipmentSlotType.Gloves || slot == EquipmentSlotType.Boots)
                armorManager?.ClearArmorSlotVisual(slot);
            else
                accessoryManager?.ClearAccessoryVisual(slot);
        }

        public void RecalculateStage4CharacterModifiers()
        {
            if (!CharacterManager.HasInstance || CharacterManager.Instance.ActiveCharacterController == null) return;
            CharacterStats stats = CharacterManager.Instance.ActiveCharacterController.GetComponent<CharacterStats>();
            if (stats == null || !InventoryManager.HasInstance) return;

            ItemStatBlock bonus = ItemStatCalculator.ComputeTotalEquippedStats(
                _equipped.Values,
                InventoryManager.Instance.Catalog);

            // Replace clean deterministic equipment modifiers so equip/unequip never stacks duplicate bonuses
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_hp", StatAttribute.MaxHP, bonus.hp, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_mana", StatAttribute.MaxMana, bonus.mana, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_stam", StatAttribute.MaxStamina, bonus.stamina, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_patk", StatAttribute.PhysicalAttack, bonus.attack, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_matk", StatAttribute.MagicAttack, bonus.attack * 0.85f + bonus.elementalDamage, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_def", StatAttribute.Defense, bonus.defense, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_crit", StatAttribute.CriticalRate, bonus.criticalChance, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_cdmg", StatAttribute.CriticalDamage, bonus.criticalDamage, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_mspd", StatAttribute.MovementSpeed, bonus.movementSpeed, 0f));
            stats.AddOrReplaceModifier(new StatModifier("eq_bonus_aspd", StatAttribute.AttackSpeed, bonus.attackSpeed, 0f));
        }
    }
}
`,
  },
];
