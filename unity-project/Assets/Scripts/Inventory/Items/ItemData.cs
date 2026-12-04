using System;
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
