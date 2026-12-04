import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE4_DATA_STATS_GUIDS = {
  CharacterData: 'f1000000000000000000000000000001',
  CharacterStatsData: 'f1000000000000000000000000000002',
  CharacterSkillData: 'f1000000000000000000000000000003',
  CharacterUltimateData: 'f1000000000000000000000000000004',
  CharacterAnimationData: 'f1000000000000000000000000000005',
  CharacterStats: 'f1000000000000000000000000000006',
  HealthSystem: 'f1000000000000000000000000000007',
  ManaSystem: 'f1000000000000000000000000000008',
  StaminaSystem: 'f1000000000000000000000000000009',
  CharacterLevelSystem: 'f1000000000000000000000000000010',
  CharacterEXPSystem: 'f1000000000000000000000000000011',
} as const;

export const UNITY_STAGE4_DATA_STATS_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // SCRIPTABLEOBJECT DATA SYSTEM
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Data/CharacterData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterData,
    summary: 'Master ScriptableObject defining an RPG character class, prefab, icon, stats, skills, ultimate, and AnimatorController.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    public enum CharacterClass
    {
        Warrior = 0,
        Mage = 1,
        Archer = 2,
        Rogue = 3,
    }

    /// <summary>
    /// Modular configuration asset for a playable RPG Character Class.
    /// Add new characters cleanly by creating an instance of this ScriptableObject.
    /// </summary>
    [CreateAssetMenu(fileName = "CharacterData", menuName = "Laplace/Character System/Character Data", order = 1)]
    public sealed class CharacterData : ScriptableObject
    {
        [Header("Identity")]
        public string characterId = "warrior";
        public string characterName = "Warrior";
        public CharacterClass characterClass = CharacterClass.Warrior;
        [TextArea(2, 5)]
        public string characterDescription = "Frontline melee fighter with high HP, heavy physical damage, and armor defense.";

        [Header("Visuals & Prefab")]
        public GameObject characterPrefab;
        public Sprite characterIcon;
        public Color themeAccentColor = new Color(0.94f, 0.27f, 0.27f, 1f);

        [Header("Modular Config Assets")]
        public CharacterStatsData characterStats;
        public CharacterSkillData[] characterSkills = new CharacterSkillData[3];
        public CharacterUltimateData ultimateSkill;
        public CharacterAnimationData animationData;
        public RuntimeAnimatorController animatorController;

        public RuntimeAnimatorController ResolveAnimatorController()
        {
            if (animatorController != null) return animatorController;
            return animationData != null ? animationData.animatorController : null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Data/CharacterStatsData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterStatsData,
    summary: 'ScriptableObject storing base RPG combat/vitality stats and per-level scaling increments per class.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterStatsData", menuName = "Laplace/Character System/Stats Data", order = 2)]
    public sealed class CharacterStatsData : ScriptableObject
    {
        [Header("Base Vitals (Level 1)")]
        [Min(1f)] public float baseMaxHP = 1400f;
        [Min(0f)] public float baseMaxMana = 180f;
        [Min(10f)] public float baseMaxStamina = 120f;

        [Header("Base Combat Attributes (Level 1)")]
        [Min(0f)] public float basePhysicalAttack = 145f;
        [Min(0f)] public float baseMagicAttack = 35f;
        [Min(0f)] public float baseDefense = 115f;
        [Range(0f, 100f)] public float baseCriticalRate = 14f;
        [Min(100f)] public float baseCriticalDamage = 155f;
        [Min(1f)] public float baseMovementSpeed = 5.4f;
        [Min(0.2f)] public float baseAttackSpeed = 1.0f;

        [Header("Regeneration (Per Second)")]
        [Min(0f)] public float hpRegenPerSecond = 8f;
        [Min(0f)] public float manaRegenPerSecond = 6f;
        [Min(0f)] public float staminaRegenPerSecond = 22f;
        [Min(0f)] public float staminaRegenDelaySeconds = 0.85f;

        [Header("Per-Level Growth Scaling")]
        public float hpPerLevel = 135f;
        public float manaPerLevel = 12f;
        public float staminaPerLevel = 4f;
        public float physicalAttackPerLevel = 14f;
        public float magicAttackPerLevel = 3f;
        public float defensePerLevel = 11f;
        public float critRatePerLevel = 0.25f;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Data/CharacterSkillData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterSkillData,
    summary: 'ScriptableObject configuring individual RPG active skill costs, cooldowns, ranges, scaling, and pooled VFX.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    public enum SkillResourceType
    {
        Mana = 0,
        Stamina = 1,
        Hybrid = 2,
    }

    [CreateAssetMenu(fileName = "CharacterSkillData", menuName = "Laplace/Character System/Skill Data", order = 3)]
    public sealed class CharacterSkillData : ScriptableObject
    {
        [Header("Identity")]
        public string skillId = "warrior_heavy_slash";
        public string skillName = "Heavy Slash";
        [TextArea(2, 4)]
        public string skillDescription = "Delivers a crushing overhead cleave dealing high physical damage.";
        public Sprite skillIcon;

        [Header("Animation & Pooled VFX")]
        public string animationTrigger = "Skill1";
        public GameObject vfxPrefab;
        public bool usesMagicScaling;

        [Header("Costs & Timings")]
        public SkillResourceType resourceType = SkillResourceType.Mana;
        [Min(0f)] public float cooldownSeconds = 6f;
        [Min(0f)] public float manaCost = 25f;
        [Min(0f)] public float staminaCost = 10f;

        [Header("Damage, Range & Progression")]
        [Min(0f)] public float baseDamageValue = 210f;
        [Range(0.1f, 5f)] public float attackScalingMultiplier = 1.45f;
        [Min(0.5f)] public float skillRange = 3.2f;
        [Min(1)] public int skillLevel = 1;
        [Min(1)] public int unlockRequiredCharacterLevel = 1;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Data/CharacterUltimateData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterUltimateData,
    summary: 'ScriptableObject configuring class Ultimate Skill energy requirements, cooldown, VFX, and damage multipliers.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterUltimateData", menuName = "Laplace/Character System/Ultimate Data", order = 4)]
    public sealed class CharacterUltimateData : ScriptableObject
    {
        [Header("Identity")]
        public string ultimateId = "warrior_berserker_awakening";
        public string ultimateName = "Berserker Awakening";
        [TextArea(2, 4)]
        public string description = "Unleashes primal battle fury, erupting in a radial shockwave and boosting power.";
        public Sprite ultimateIcon;

        [Header("Activation Requirements")]
        [Range(10f, 100f)] public float requiredEnergy = 100f;
        [Min(5f)] public float cooldownSeconds = 28f;

        [Header("Damage & Visual Effects")]
        public string animationTrigger = "Ultimate";
        public GameObject ultimateVfxPrefab;
        public bool usesMagicScaling;
        [Min(0f)] public float baseDamageValue = 520f;
        [Range(0.5f, 6f)] public float damageScalingMultiplier = 2.6f;
        [Min(1f)] public float effectRadius = 6f;
        [Min(0f)] public float auraDurationSeconds = 8f;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Data/CharacterAnimationData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterAnimationData,
    summary: 'ScriptableObject storing per-character AnimatorController, BlendTree locomotion speeds, and action clip metadata.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterAnimationData", menuName = "Laplace/Character System/Animation Data", order = 5)]
    public sealed class CharacterAnimationData : ScriptableObject
    {
        [Header("Animator Controller (Separate Per Class)")]
        public RuntimeAnimatorController animatorController;

        [Header("Locomotion BlendTree Thresholds")]
        public float walkSpeedThreshold = 1.8f;
        public float runSpeedThreshold = 4.6f;
        public float sprintSpeedThreshold = 7.2f;
        [Range(0.02f, 0.35f)] public float locomotionDampTime = 0.1f;

        [Header("Crossfade Transitions")]
        [Range(0.04f, 0.4f)] public float stateCrossFadeSeconds = 0.12f;

        [Header("Placeholder Clip References")]
        public AnimationClip idleClip;
        public AnimationClip walkClip;
        public AnimationClip runClip;
        public AnimationClip sprintClip;
        public AnimationClip jumpClip;
        public AnimationClip fallClip;
        public AnimationClip landingClip;
        public AnimationClip attackClip;
        public AnimationClip heavyAttackClip;
        public AnimationClip skill1Clip;
        public AnimationClip skill2Clip;
        public AnimationClip skill3Clip;
        public AnimationClip ultimateClip;
        public AnimationClip hitReactionClip;
        public AnimationClip deathClip;
    }
}
`,
  },

  // =========================================================================
  // RUNTIME STATS, HEALTH, MANA & STAMINA SYSTEMS
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Stats/CharacterStats.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterStats,
    summary: 'Event-driven runtime stat calculator combining ScriptableObject base stats, level scaling, and timed buffs/debuffs.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Stats/HealthSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.HealthSystem,
    summary: 'Clamped Health Point system supporting damage mitigation, healing, regeneration, and death events.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class HealthSystem : MonoBehaviour
    {
        public event Action<float, float> OnHealthChanged; // current, max
        public event Action<float> OnDamaged;
        public event Action<float> OnHealed;
        public event Action OnDeath;

        public float CurrentHP { get; private set; }
        public float MaxHP { get; private set; }
        public float NormalizedHP => MaxHP > 0f ? Mathf.Clamp01(CurrentHP / MaxHP) : 0f;
        public bool IsDead { get; private set; }

        private float _regenPerSecond;

        public void Initialize(float maxHP, float regenPerSecond, bool resetToFull = true)
        {
            MaxHP = Mathf.Max(1f, maxHP);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            CurrentHP = resetToFull ? MaxHP : Mathf.Clamp(CurrentHP, 0f, MaxHP);
            IsDead = CurrentHP <= 0f;
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public void UpdateMaxHealth(float newMaxHP, bool preserveRatio = true)
        {
            float ratio = NormalizedHP;
            MaxHP = Mathf.Max(1f, newMaxHP);
            CurrentHP = preserveRatio ? Mathf.Clamp(MaxHP * ratio, 0f, MaxHP) : Mathf.Clamp(CurrentHP, 0f, MaxHP);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public float ApplyDamage(float rawDamage, float targetDefense)
        {
            if (IsDead || rawDamage <= 0f) return 0f;
            float mitigation = 100f / (100f + Mathf.Max(0f, targetDefense));
            float finalDamage = Mathf.Max(1f, rawDamage * mitigation);

            CurrentHP = Mathf.Clamp(CurrentHP - finalDamage, 0f, MaxHP);
            OnDamaged?.Invoke(finalDamage);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);

            if (CurrentHP <= 0f)
            {
                IsDead = true;
                OnDeath?.Invoke();
            }

            return finalDamage;
        }

        public float Heal(float amount)
        {
            if (IsDead || amount <= 0f || CurrentHP >= MaxHP) return 0f;
            float previous = CurrentHP;
            CurrentHP = Mathf.Clamp(CurrentHP + amount, 0f, MaxHP);
            float healed = CurrentHP - previous;
            if (healed > 0f)
            {
                OnHealed?.Invoke(healed);
                OnHealthChanged?.Invoke(CurrentHP, MaxHP);
            }
            return healed;
        }

        public void ReviveFull()
        {
            IsDead = false;
            CurrentHP = MaxHP;
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (IsDead || _regenPerSecond <= 0f || CurrentHP >= MaxHP) return;
            CurrentHP = Mathf.Clamp(CurrentHP + _regenPerSecond * deltaTime, 0f, MaxHP);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Stats/ManaSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.ManaSystem,
    summary: 'Clamped Mana Point resource manager enforcing skill cost validation and passive regeneration.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class ManaSystem : MonoBehaviour
    {
        public event Action<float, float> OnManaChanged; // current, max

        public float CurrentMana { get; private set; }
        public float MaxMana { get; private set; }
        public float NormalizedMana => MaxMana > 0f ? Mathf.Clamp01(CurrentMana / MaxMana) : 0f;

        private float _regenPerSecond;

        public void Initialize(float maxMana, float regenPerSecond, bool resetToFull = true)
        {
            MaxMana = Mathf.Max(0f, maxMana);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            CurrentMana = resetToFull ? MaxMana : Mathf.Clamp(CurrentMana, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public void UpdateMaxMana(float newMaxMana, bool preserveRatio = true)
        {
            float ratio = NormalizedMana;
            MaxMana = Mathf.Max(0f, newMaxMana);
            CurrentMana = preserveRatio ? Mathf.Clamp(MaxMana * ratio, 0f, MaxMana) : Mathf.Clamp(CurrentMana, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public bool HasEnoughMana(float cost) => CurrentMana >= Mathf.Max(0f, cost);

        public bool TryConsumeMana(float cost)
        {
            float safeCost = Mathf.Max(0f, cost);
            if (!HasEnoughMana(safeCost)) return false;

            CurrentMana = Mathf.Clamp(CurrentMana - safeCost, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
            return true;
        }

        public void RestoreMana(float amount)
        {
            if (amount <= 0f || CurrentMana >= MaxMana) return;
            CurrentMana = Mathf.Clamp(CurrentMana + amount, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (_regenPerSecond <= 0f || CurrentMana >= MaxMana) return;
            CurrentMana = Mathf.Clamp(CurrentMana + _regenPerSecond * deltaTime, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Stats/StaminaSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.StaminaSystem,
    summary: 'Non-negative Stamina system with configurable action costs (Sprint, Dodge, Dash, Physical skills) and delayed regen.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    public enum StaminaActionType
    {
        SprintPerSecond = 0,
        Dodge = 1,
        Dash = 2,
        PhysicalSkill = 3,
    }

    [DisallowMultipleComponent]
    public sealed class StaminaSystem : MonoBehaviour
    {
        [Header("Configurable Action Costs")]
        [SerializeField] private float sprintCostPerSecond = 18f;
        [SerializeField] private float dodgeCost = 24f;
        [SerializeField] private float dashCost = 20f;

        public event Action<float, float> OnStaminaChanged; // current, max

        public float CurrentStamina { get; private set; }
        public float MaxStamina { get; private set; }
        public float NormalizedStamina => MaxStamina > 0f ? Mathf.Clamp01(CurrentStamina / MaxStamina) : 0f;

        private float _regenPerSecond;
        private float _regenDelaySeconds;
        private float _regenCooldownTimer;

        public void Initialize(float maxStamina, float regenPerSecond, float regenDelaySeconds, bool resetToFull = true)
        {
            MaxStamina = Mathf.Max(1f, maxStamina);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            _regenDelaySeconds = Mathf.Max(0f, regenDelaySeconds);
            CurrentStamina = resetToFull ? MaxStamina : Mathf.Clamp(CurrentStamina, 0f, MaxStamina);
            _regenCooldownTimer = 0f;
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }

        public void UpdateMaxStamina(float newMaxStamina)
        {
            MaxStamina = Mathf.Max(1f, newMaxStamina);
            CurrentStamina = Mathf.Clamp(CurrentStamina, 0f, MaxStamina);
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }

        public float GetActionCost(StaminaActionType action, float customCost = 0f)
        {
            return action switch
            {
                StaminaActionType.SprintPerSecond => sprintCostPerSecond,
                StaminaActionType.Dodge => dodgeCost,
                StaminaActionType.Dash => dashCost,
                _ => Mathf.Max(0f, customCost),
            };
        }

        public bool CanPerformAction(float cost) => CurrentStamina >= Mathf.Max(0f, cost);

        public bool TryConsumeStamina(float cost)
        {
            float safeCost = Mathf.Max(0f, cost);
            if (!CanPerformAction(safeCost)) return false;

            CurrentStamina = Mathf.Clamp(CurrentStamina - safeCost, 0f, MaxStamina);
            _regenCooldownTimer = _regenDelaySeconds;
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
            return true;
        }

        public bool TrySprintStep(float deltaTime)
        {
            float stepCost = sprintCostPerSecond * Mathf.Max(0f, deltaTime);
            return TryConsumeStamina(stepCost);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (_regenCooldownTimer > 0f)
            {
                _regenCooldownTimer = Mathf.Max(0f, _regenCooldownTimer - deltaTime);
                return;
            }

            if (_regenPerSecond <= 0f || CurrentStamina >= MaxStamina) return;
            CurrentStamina = Mathf.Clamp(CurrentStamina + _regenPerSecond * deltaTime, 0f, MaxStamina);
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }
    }
}
`,
  },

  // =========================================================================
  // CHARACTER PROGRESSION (LEVEL & EXP — BACKEND VALIDATED)
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Progression/CharacterLevelSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterLevelSystem,
    summary: 'Manages Character Level (1..MaxLevel), triggers stat growth & Level Up events, and connects to backend sync.',
    content: `using System;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Progression
{
    [DisallowMultipleComponent]
    public sealed class CharacterLevelSystem : MonoBehaviour
    {
        [Header("Configurable Level Bounds")]
        [SerializeField, Min(1)] private int maxLevel = 60;

        public event Action<int> OnLevelUp;
        public event Action<int, int, int> OnLevelStateSynced; // level, currentExp, requiredExp

        public int CurrentLevel { get; private set; } = 1;
        public int MaxLevel => maxLevel;

        private CharacterStats _stats;
        private CharacterEXPSystem _expSystem;

        public void Initialize(CharacterStats stats, CharacterEXPSystem expSystem, int initialLevel = 1, int initialExp = 0, int initialTotalExp = 0)
        {
            _stats = stats;
            _expSystem = expSystem;

            CurrentLevel = Mathf.Clamp(initialLevel, 1, maxLevel);
            if (_expSystem != null)
            {
                _expSystem.Configure(CurrentLevel, maxLevel, initialExp, initialTotalExp);
            }

            if (_stats != null)
            {
                _stats.SetLevel(CurrentLevel);
            }

            NotifySynced();
        }

        /// <summary>
        /// Applies authoritative progression returned from the Firebase Cloud Function grantCharacterExp.
        /// Never mutates Firestore EXP directly from the Unity client.
        /// </summary>
        public void ApplyBackendSyncedProgression(int serverLevel, int serverExp, int serverTotalExp)
        {
            int previousLevel = CurrentLevel;
            int clampedLevel = Mathf.Clamp(serverLevel, 1, maxLevel);

            CurrentLevel = clampedLevel;
            if (_expSystem != null)
            {
                _expSystem.Configure(clampedLevel, maxLevel, serverExp, serverTotalExp);
            }

            if (_stats != null && clampedLevel != previousLevel)
            {
                _stats.SetLevel(clampedLevel);
            }

            if (clampedLevel > previousLevel)
            {
                OnLevelUp?.Invoke(clampedLevel);
            }

            NotifySynced();
        }

        private void NotifySynced()
        {
            int curExp = _expSystem != null ? _expSystem.CurrentEXP : 0;
            int reqExp = _expSystem != null ? _expSystem.RequiredEXP : CharacterEXPSystem.CalculateRequiredExp(CurrentLevel);
            OnLevelStateSynced?.Invoke(CurrentLevel, curExp, reqExp);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Progression/CharacterEXPSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_DATA_STATS_GUIDS.CharacterEXPSystem,
    summary: 'Tracks Character EXP, Required EXP curve (120 * level^2), Progress ratio, and Cloud Function sync requests.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Progression
{
    [DisallowMultipleComponent]
    public sealed class CharacterEXPSystem : MonoBehaviour
    {
        public event Action<int, int, float> OnExpUpdated; // currentExp, requiredExp, normalizedRatio

        public int CurrentEXP { get; private set; }
        public int TotalEXP { get; private set; }
        public int RequiredEXP { get; private set; } = 120;
        public float LevelProgress => RequiredEXP > 0 ? Mathf.Clamp01((float)CurrentEXP / RequiredEXP) : 1f;

        private int _currentLevel = 1;
        private int _maxLevel = 60;

        public static int CalculateRequiredExp(int level)
        {
            int safeLevel = Mathf.Max(1, level);
            return 120 * safeLevel * safeLevel;
        }

        public void Configure(int level, int maxLevel, int exp, int totalExp)
        {
            _currentLevel = Mathf.Clamp(level, 1, maxLevel);
            _maxLevel = Mathf.Max(1, maxLevel);
            RequiredEXP = _currentLevel >= _maxLevel ? 0 : CalculateRequiredExp(_currentLevel);
            CurrentEXP = _currentLevel >= _maxLevel ? 0 : Mathf.Max(0, exp);
            TotalEXP = Mathf.Max(0, totalExp);
            OnExpUpdated?.Invoke(CurrentEXP, RequiredEXP, LevelProgress);
        }

        /// <summary>
        /// Preview helper calculating expected level/EXP state matching the backend Cloud Function curve.
        /// Authoritative writes must always invoke Firebase Functions grantCharacterExp.
        /// </summary>
        public (int nextLevel, int nextExp, int nextTotalExp) PreviewBackendExpCurve(int deltaExp)
        {
            int safeDelta = Mathf.Max(0, deltaExp);
            int level = _currentLevel;
            int exp = CurrentEXP + safeDelta;
            int total = TotalEXP + safeDelta;

            while (level < _maxLevel && exp >= CalculateRequiredExp(level))
            {
                exp -= CalculateRequiredExp(level);
                level += 1;
            }

            if (level >= _maxLevel)
            {
                exp = 0;
            }

            return (level, exp, total);
        }
    }
}
`,
  },
];
