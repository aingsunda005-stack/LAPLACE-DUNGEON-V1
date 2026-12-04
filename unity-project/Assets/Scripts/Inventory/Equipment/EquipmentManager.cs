using System;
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
