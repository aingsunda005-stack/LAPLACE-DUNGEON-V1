using System;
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
