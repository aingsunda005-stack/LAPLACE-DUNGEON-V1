using System.Collections.Generic;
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
