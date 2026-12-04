using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    public enum StatAttribute
    {
        MaxHP,
        MaxMana,
        MaxStamina,
        PhysicalAttack,
        MagicAttack,
        Defense,
        CriticalRate,
        CriticalDamage,
        MovementSpeed,
        AttackSpeed,
    }

    [Serializable]
    public sealed class StatModifier
    {
        public string modifierId;
        public StatAttribute attribute;
        public float flatBonus;
        public float percentMultiplier; // e.g., +0.20f for +20% buff, -0.15f for 15% debuff
        public float remainingSeconds;
        public bool isPermanent;

        public StatModifier(string id, StatAttribute attr, float flat, float pct, float durationSeconds = 0f)
        {
            modifierId = id;
            attribute = attr;
            flatBonus = flat;
            percentMultiplier = pct;
            remainingSeconds = durationSeconds;
            isPermanent = durationSeconds <= 0f;
        }
    }

    /// <summary>
    /// Computes final runtime attributes from CharacterStatsData + character level + active buffs/debuffs.
    /// Avoids per-frame polling by recalculating only when level or modifiers change.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterStats : MonoBehaviour
    {
        private CharacterStatsData _baseData;
        private int _currentLevel = 1;
        private readonly List<StatModifier> _activeModifiers = new List<StatModifier>(8);
        private bool _isDirty = true;

        public event Action OnStatsRecalculated;

        public float MaxHP { get; private set; }
        public float MaxMana { get; private set; }
        public float MaxStamina { get; private set; }
        public float PhysicalAttack { get; private set; }
        public float MagicAttack { get; private set; }
        public float Defense { get; private set; }
        public float CriticalRate { get; private set; }
        public float CriticalDamage { get; private set; }
        public float MovementSpeed { get; private set; }
        public float AttackSpeed { get; private set; }

        public CharacterStatsData BaseData => _baseData;
        public IReadOnlyList<StatModifier> ActiveModifiers => _activeModifiers;

        public void Initialize(CharacterStatsData statsData, int level = 1)
        {
            _baseData = statsData;
            _currentLevel = Mathf.Max(1, level);
            _activeModifiers.Clear();
            _isDirty = true;
            RecalculateIfNeeded();
        }

        public void SetLevel(int newLevel)
        {
            int clamped = Mathf.Max(1, newLevel);
            if (_currentLevel == clamped) return;
            _currentLevel = clamped;
            _isDirty = true;
            RecalculateIfNeeded();
        }

        public void AddOrReplaceModifier(StatModifier modifier)
        {
            if (modifier == null) return;
            for (int i = 0; i < _activeModifiers.Count; i++)
            {
                if (_activeModifiers[i].modifierId == modifier.modifierId)
                {
                    _activeModifiers[i] = modifier;
                    _isDirty = true;
                    RecalculateIfNeeded();
                    return;
                }
            }

            _activeModifiers.Add(modifier);
            _isDirty = true;
            RecalculateIfNeeded();
        }

        public void RemoveModifier(string modifierId)
        {
            for (int i = _activeModifiers.Count - 1; i >= 0; i--)
            {
                if (_activeModifiers[i].modifierId == modifierId)
                {
                    _activeModifiers.RemoveAt(i);
                    _isDirty = true;
                }
            }
            RecalculateIfNeeded();
        }

        public void TickTimedModifiers(float deltaTime)
        {
            if (_activeModifiers.Count == 0) return;
            bool expiredAny = false;
            for (int i = _activeModifiers.Count - 1; i >= 0; i--)
            {
                StatModifier mod = _activeModifiers[i];
                if (mod.isPermanent) continue;
                mod.remainingSeconds -= deltaTime;
                if (mod.remainingSeconds <= 0f)
                {
                    _activeModifiers.RemoveAt(i);
                    expiredAny = true;
                }
            }

            if (expiredAny)
            {
                _isDirty = true;
                RecalculateIfNeeded();
            }
        }

        public void RecalculateIfNeeded()
        {
            if (!_isDirty || _baseData == null) return;
            _isDirty = false;

            int levelOffset = Mathf.Max(0, _currentLevel - 1);
            MaxHP = ApplyModifiers(StatAttribute.MaxHP, _baseData.baseMaxHP + _baseData.hpPerLevel * levelOffset, 1f);
            MaxMana = ApplyModifiers(StatAttribute.MaxMana, _baseData.baseMaxMana + _baseData.manaPerLevel * levelOffset, 0f);
            MaxStamina = ApplyModifiers(StatAttribute.MaxStamina, _baseData.baseMaxStamina + _baseData.staminaPerLevel * levelOffset, 10f);
            PhysicalAttack = ApplyModifiers(StatAttribute.PhysicalAttack, _baseData.basePhysicalAttack + _baseData.physicalAttackPerLevel * levelOffset, 0f);
            MagicAttack = ApplyModifiers(StatAttribute.MagicAttack, _baseData.baseMagicAttack + _baseData.magicAttackPerLevel * levelOffset, 0f);
            Defense = ApplyModifiers(StatAttribute.Defense, _baseData.baseDefense + _baseData.defensePerLevel * levelOffset, 0f);
            CriticalRate = Mathf.Clamp(ApplyModifiers(StatAttribute.CriticalRate, _baseData.baseCriticalRate + _baseData.critRatePerLevel * levelOffset, 0f), 0f, 100f);
            CriticalDamage = ApplyModifiers(StatAttribute.CriticalDamage, _baseData.baseCriticalDamage, 100f);
            MovementSpeed = ApplyModifiers(StatAttribute.MovementSpeed, _baseData.baseMovementSpeed, 0.5f);
            AttackSpeed = ApplyModifiers(StatAttribute.AttackSpeed, _baseData.baseAttackSpeed, 0.25f);

            OnStatsRecalculated?.Invoke();
        }

        private float ApplyModifiers(StatAttribute attribute, float baseValue, float minClamp)
        {
            float flat = 0f;
            float pct = 0f;
            for (int i = 0; i < _activeModifiers.Count; i++)
            {
                StatModifier mod = _activeModifiers[i];
                if (mod.attribute != attribute) continue;
                flat += mod.flatBonus;
                pct += mod.percentMultiplier;
            }
            return Mathf.Max(minClamp, (baseValue + flat) * (1f + pct));
        }
    }
}
