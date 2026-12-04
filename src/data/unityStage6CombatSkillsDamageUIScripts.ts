import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE6_SKILLS_DAMAGE_UI_GUIDS = {
  SkillAttackController: 'f6000000000000000000000000000012',
  SkillHitDetection: 'f6000000000000000000000000000013',
  UltimateAttackController: 'f6000000000000000000000000000014',
  DamageCalculator: 'f6000000000000000000000000000015',
  DamageReceiver: 'f6000000000000000000000000000016',
  CriticalHitSystem: 'f6000000000000000000000000000017',
  CooldownManager: 'f6000000000000000000000000000018',
  HitEffectManager: 'f6000000000000000000000000000019',
  DamageNumberUI: 'f6000000000000000000000000000020',
  CameraShakeController: 'f6000000000000000000000000000021',
  CombatUIManager: 'f6000000000000000000000000000022',
  SkillCooldownUI: 'f6000000000000000000000000000023',
  TargetLockUI: 'f6000000000000000000000000000024',
  TouchCombatController: 'f6000000000000000000000000000025',
} as const;

export const UNITY_STAGE6_COMBAT_SKILLS_DAMAGE_UI_SCRIPTS: UnityFileRecord[] = [
  {
    path: 'Assets/Scripts/CombatSystem/Skills/SkillHitDetection.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.SkillHitDetection,
    summary: 'NonAlloc area and single-target skill hit detection bridging Stage 4 CharacterSkillData to DamageCalculator.',
    content: `using System;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillHitDetection : MonoBehaviour
    {
        [SerializeField] private LayerMask enemyLayerMask = ~0;
        private readonly Collider[] _overlapBuffer = new Collider[24];

        public int ExecuteSkillHits(
            GameObject attacker,
            CharacterSkillData skillData,
            CharacterStats stats,
            Vector3 origin,
            Vector3 forward,
            DamageReceiver lockedTarget = null)
        {
            if (skillData == null) return 0;

            string baseEventId = $"skill_{skillData.skillId}_{Time.frameCount}_{Guid.NewGuid():N}";
            int totalHits = 0;

            if (!skillData.isAreaOfEffect && lockedTarget != null && lockedTarget.IsValidTarget)
            {
                float dist = Vector3.Distance(origin, lockedTarget.transform.position);
                if (dist <= skillData.rangeMeters + 1f)
                {
                    if (ApplyToReceiver(attacker, skillData, stats, lockedTarget, $"{baseEventId}_{lockedTarget.GetInstanceID()}", forward))
                    {
                        return 1;
                    }
                }
            }

            float radius = skillData.isAreaOfEffect ? Mathf.Max(2.5f, skillData.rangeMeters * 0.65f) : skillData.rangeMeters;
            Vector3 center = skillData.isAreaOfEffect ? origin + forward * (skillData.rangeMeters * 0.4f) : origin;
            int count = Physics.OverlapSphereNonAlloc(center, radius, _overlapBuffer, enemyLayerMask, QueryTriggerInteraction.Ignore);

            for (int i = 0; i < count; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null || col.gameObject == attacker) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                if (ApplyToReceiver(attacker, skillData, stats, receiver, $"{baseEventId}_{receiver.GetInstanceID()}", forward))
                {
                    totalHits++;
                    if (!skillData.isAreaOfEffect) break;
                }
            }

            return totalHits;
        }

        private bool ApplyToReceiver(
            GameObject attacker,
            CharacterSkillData skillData,
            CharacterStats stats,
            DamageReceiver receiver,
            string hitEventId,
            Vector3 forward)
        {
            Vector3 dir = (receiver.transform.position - attacker.transform.position);
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f) dir.Normalize(); else dir = forward;

            DamageRequest req = new DamageRequest
            {
                HitEventId = hitEventId,
                Attacker = attacker,
                BaseDamage = skillData.baseDamage,
                PhysicalAttack = stats != null ? stats.PhysicalAttack : 100f,
                MagicAttack = stats != null ? stats.MagicAttack : 100f,
                DamageMultiplier = skillData.scalingMultiplier,
                UsesMagic = skillData.usesMagicScaling,
                CriticalRate = stats != null ? stats.CriticalRate : 15f,
                CriticalDamage = stats != null ? stats.CriticalDamage : 150f,
                KnockbackForce = 2.4f,
                HitDirection = dir,
                EffectType = skillData.usesMagicScaling ? CombatHitEffectType.MagicImpact : CombatHitEffectType.SwordSlash
            };

            DamageResult result = DamageCalculator.ApplyDamageToReceiver(req, receiver);
            if (result.Applied)
            {
                CombatManager.Instance?.HitEffects?.SpawnHitEffect(
                    result.IsCritical ? CombatHitEffectType.CriticalHit : req.EffectType,
                    receiver.transform.position + Vector3.up * 1.15f,
                    result.FinalDamage,
                    result.IsCritical);
                return true;
            }
            return false;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Skills/SkillAttackController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.SkillAttackController,
    summary: 'Integrates Stage 4 SkillManager, ManaSystem, CooldownManager, and pooled VFX into Stage 6 real-time combat.',
    content: `using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Skills;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Targeting;
using Laplace.Game.CombatSystem.Ultimate;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillAttackController : MonoBehaviour
    {
        [Header("Stage 4 Skill & Resource Integration")]
        [SerializeField] private SkillManager skillManager;
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private ManaSystem manaSystem;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CharacterAnimationController animationController;

        [Header("Stage 6 Combat Modules")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private SkillHitDetection skillHitDetection;
        [SerializeField] private TargetLockManager targetLockManager;
        [SerializeField] private UltimateAttackController ultimateAttackController;

        public bool TryCastSkill(int slotIndex)
        {
            if (skillManager == null || stateManager == null) return false;
            string cdKey = $"Skill{slotIndex + 1}";
            if (cooldownManager != null && cooldownManager.IsOnCooldown(cdKey)) return false;

            var skillData = skillManager.GetSkillData(slotIndex);
            if (skillData == null) return false;
            if (manaSystem != null && manaSystem.CurrentMana < skillData.manaCost) return false;
            if (staminaSystem != null && staminaSystem.CurrentStamina < skillData.staminaCost) return false;
            if (!stateManager.TrySetState(CombatState.CastingSkill, 0.55f)) return false;

            if (!skillManager.TryUseSkill(slotIndex))
            {
                stateManager.TrySetState(CombatState.Idle);
                return false;
            }

            cooldownManager?.StartCooldown(cdKey, skillData.cooldownSeconds);
            animationController?.TriggerSkill(slotIndex);
            targetLockManager?.FaceLockedTarget(transform);

            int hits = skillHitDetection != null
                ? skillHitDetection.ExecuteSkillHits(
                    gameObject,
                    skillData,
                    characterStats,
                    transform.position,
                    transform.forward,
                    targetLockManager != null ? targetLockManager.LockedTarget : null)
                : 0;

            if (hits > 0)
            {
                ultimateAttackController?.AddEnergy(20f);
            }

            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Ultimate/UltimateAttackController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.UltimateAttackController,
    summary: 'Cinematic class Ultimate controller (Berserker Awakening, Meteor Storm, Celestial Barrage, Shadow Execution) with energy and capped camera shake.',
    content: `using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CharacterSystem.Ultimate;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Ultimate
{
    [DisallowMultipleComponent]
    public sealed class UltimateAttackController : MonoBehaviour
    {
        public const string CooldownKey = "Ultimate";

        [Header("Stage 4 Integration")]
        [SerializeField] private UltimateManager ultimateManager;
        [SerializeField] private CharacterUltimateData ultimateData;
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private CharacterAnimationController animationController;

        [Header("Stage 6 Integration")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private LayerMask enemyLayerMask = ~0;
        [SerializeField] private AudioSource sfxSource;
        [SerializeField] private AudioClip ultimateClip;

        public float CurrentEnergy { get; private set; }
        public float RequiredEnergy => ultimateData != null ? ultimateData.requiredEnergy : 100f;

        public event Action<float, float> OnEnergyChanged;
        public event Action<CharacterUltimateData> OnUltimateTriggered;

        private readonly Collider[] _overlapBuffer = new Collider[32];

        public void AddEnergy(float amount)
        {
            if (amount <= 0f) return;
            CurrentEnergy = Mathf.Clamp(CurrentEnergy + amount, 0f, RequiredEnergy);
            OnEnergyChanged?.Invoke(CurrentEnergy, RequiredEnergy);
        }

        public bool TryCastUltimate()
        {
            if (stateManager == null || ultimateData == null) return false;
            if (cooldownManager != null && cooldownManager.IsOnCooldown(CooldownKey)) return false;
            if (CurrentEnergy < RequiredEnergy) return false;
            if (!stateManager.TrySetState(CombatState.CastingUltimate, 0.95f)) return false;

            CurrentEnergy = 0f;
            OnEnergyChanged?.Invoke(CurrentEnergy, RequiredEnergy);
            cooldownManager?.StartCooldown(CooldownKey, ultimateData.cooldownSeconds);
            ultimateManager?.TryActivateUltimate();
            animationController?.TriggerUltimate();
            if (sfxSource != null && ultimateClip != null) sfxSource.PlayOneShot(ultimateClip);

            int hitCount = Physics.OverlapSphereNonAlloc(transform.position, ultimateData.effectRadius, _overlapBuffer, enemyLayerMask);
            string baseEventId = $"ult_{ultimateData.ultimateId}_{Time.frameCount}_{Guid.NewGuid():N}";

            for (int i = 0; i < hitCount; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null || col.gameObject == gameObject) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                Vector3 dir = (col.transform.position - transform.position);
                dir.y = 0f;
                if (dir.sqrMagnitude > 0.001f) dir.Normalize();

                DamageRequest req = new DamageRequest
                {
                    HitEventId = $"{baseEventId}_{receiver.GetInstanceID()}",
                    Attacker = gameObject,
                    BaseDamage = ultimateData.baseDamage,
                    PhysicalAttack = characterStats != null ? characterStats.PhysicalAttack : 120f,
                    MagicAttack = characterStats != null ? characterStats.MagicAttack : 120f,
                    DamageMultiplier = ultimateData.scalingMultiplier,
                    UsesMagic = ultimateData.usesMagicScaling,
                    CriticalRate = characterStats != null ? characterStats.CriticalRate : 20f,
                    CriticalDamage = characterStats != null ? characterStats.CriticalDamage : 165f,
                    IsGuardBreak = true,
                    KnockbackForce = 4.2f,
                    HitDirection = dir,
                    EffectType = CombatHitEffectType.UltimateImpact
                };

                DamageResult res = DamageCalculator.ApplyDamageToReceiver(req, receiver);
                if (res.Applied)
                {
                    CombatManager.Instance?.HitEffects?.SpawnHitEffect(
                        CombatHitEffectType.UltimateImpact,
                        col.transform.position + Vector3.up * 1.25f,
                        res.FinalDamage,
                        res.IsCritical);
                }
            }

            // Android-safe subtle camera shake cap
            CombatManager.Instance?.HitEffects?.TriggerCameraShake(0.32f, 0.28f);
            OnUltimateTriggered?.Invoke(ultimateData);
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Damage/CriticalHitSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.CriticalHitSystem,
    summary: 'Server-safe critical hit evaluator enforcing stat-based Critical Rate caps and Critical Damage multipliers.',
    content: `using UnityEngine;

namespace Laplace.Game.CombatSystem.Damage
{
    public static class CriticalHitSystem
    {
        public const float MaxCriticalRatePercent = 85f;

        public static bool RollCritical(float criticalRatePercent, float? deterministicRoll01 = null)
        {
            float clampedRate = Mathf.Clamp(criticalRatePercent, 0f, MaxCriticalRatePercent);
            float roll = deterministicRoll01.HasValue
                ? Mathf.Clamp(deterministicRoll01.Value, 0f, 0.999999f)
                : Random.value;

            return roll * 100f < clampedRate;
        }

        public static float GetCriticalMultiplier(float criticalDamagePercent)
        {
            return Mathf.Max(1f, criticalDamagePercent / 100f);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Damage/DamageCalculator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.DamageCalculator,
    summary: 'Centralized combat damage pipeline supporting Physical/Magic/Critical/True damage, deduplication, and server validation payloads.',
    content: `using System.Collections.Generic;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Damage
{
    public enum DamageType
    {
        Physical,
        Magic,
        Critical,
        True
    }

    public struct DamageRequest
    {
        public string HitEventId;
        public GameObject Attacker;
        public float BaseDamage;
        public float PhysicalAttack;
        public float MagicAttack;
        public float DamageMultiplier;
        public bool UsesMagic;
        public bool IsTrueDamage;
        public float CriticalRate;
        public float CriticalDamage;
        public bool IsGuardBreak;
        public float KnockbackForce;
        public Vector3 HitDirection;
        public CombatHitEffectType EffectType;
    }

    public struct DamageResult
    {
        public bool Applied;
        public DamageType DamageType;
        public int FinalDamage;
        public bool IsCritical;
        public bool WasBlocked;
        public bool GuardBroken;
        public string ServerValidationPayload;
    }

    /// <summary>
    /// Single source of truth for client combat damage calculation and future multiplayer server validation packets.
    /// </summary>
    public static class DamageCalculator
    {
        private static readonly HashSet<string> ProcessedHitEvents = new HashSet<string>();

        public static void ClearHitCache() => ProcessedHitEvents.Clear();

        public static DamageResult CalculateDamage(DamageRequest request, float targetDefense, bool isTargetBlocking, float blockReduction, bool isTargetInvulnerable)
        {
            if (isTargetInvulnerable)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            if (!string.IsNullOrEmpty(request.HitEventId))
            {
                if (ProcessedHitEvents.Contains(request.HitEventId))
                {
                    return new DamageResult { Applied = false, FinalDamage = 0 };
                }

                if (ProcessedHitEvents.Count > 512) ProcessedHitEvents.Clear();
                ProcessedHitEvents.Add(request.HitEventId);
            }

            float statPower = request.UsesMagic ? Mathf.Max(0f, request.MagicAttack) : Mathf.Max(0f, request.PhysicalAttack);
            float preCrit = (Mathf.Max(0f, request.BaseDamage) + statPower * 0.85f) * Mathf.Max(0f, request.DamageMultiplier);

            bool isCrit = !request.IsTrueDamage && CriticalHitSystem.RollCritical(request.CriticalRate);
            float rawAfterCrit = preCrit * (isCrit ? CriticalHitSystem.GetCriticalMultiplier(request.CriticalDamage) : 1f);

            float mitigation = request.IsTrueDamage ? 0f : Mathf.Max(0f, targetDefense) / (Mathf.Max(0f, targetDefense) + 180f);
            float afterDefense = rawAfterCrit * (1f - mitigation);

            bool guardBroken = isTargetBlocking && request.IsGuardBreak;
            bool wasBlocked = isTargetBlocking && !guardBroken;
            if (wasBlocked)
            {
                afterDefense *= 1f - Mathf.Clamp(blockReduction, 0f, 0.9f);
            }

            int finalDamage = preCrit <= 0f ? 0 : Mathf.Max(1, Mathf.RoundToInt(afterDefense));
            DamageType type = request.IsTrueDamage
                ? DamageType.True
                : isCrit
                    ? DamageType.Critical
                    : request.UsesMagic
                        ? DamageType.Magic
                        : DamageType.Physical;

            return new DamageResult
            {
                Applied = true,
                DamageType = type,
                FinalDamage = finalDamage,
                IsCritical = isCrit,
                WasBlocked = wasBlocked,
                GuardBroken = guardBroken,
                ServerValidationPayload = $"{request.HitEventId}|{type}|{finalDamage}|{(isCrit ? 1 : 0)}"
            };
        }

        public static DamageResult ApplyDamageToReceiver(DamageRequest request, DamageReceiver receiver)
        {
            if (receiver == null || !receiver.IsValidTarget)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            return receiver.ReceiveDamage(request);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Damage/DamageReceiver.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.DamageReceiver,
    summary: 'Target/Player HealthSystem & Block/Dodge bridge validating hits, applying knockback, and forwarding damage.',
    content: `using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Defense;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Damage
{
    [DisallowMultipleComponent]
    public sealed class DamageReceiver : MonoBehaviour
    {
        [Header("Health & Stats")]
        [SerializeField] private HealthSystem healthSystem;
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private float fallbackMaxHp = 1000f;
        [SerializeField] private float fallbackDefense = 75f;

        [Header("Defense & Reactions")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private DodgeController dodgeController;
        [SerializeField] private BlockController blockController;
        [SerializeField] private CharacterAnimationController animationController;

        public float CurrentHp => healthSystem != null ? healthSystem.CurrentHealth : _localHp;
        public float MaxHp => healthSystem != null ? healthSystem.MaxHealth : fallbackMaxHp;
        public bool IsValidTarget => gameObject.activeInHierarchy && CurrentHp > 0f && (stateManager == null || !stateManager.IsDead);

        public event Action<DamageResult> OnDamageApplied;

        private float _localHp;

        private void Awake()
        {
            _localHp = fallbackMaxHp;
        }

        public DamageResult ReceiveDamage(DamageRequest request)
        {
            if (!IsValidTarget)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            bool invulnerable = dodgeController != null && dodgeController.IsInvulnerable;
            bool blocking = blockController != null && blockController.IsBlocking;
            float blockReduction = blockController != null ? blockController.DamageReduction : 0.6f;
            float def = characterStats != null ? characterStats.Defense : fallbackDefense;

            DamageResult result = DamageCalculator.CalculateDamage(request, def, blocking, blockReduction, invulnerable);
            if (!result.Applied)
            {
                return result;
            }

            if (blocking)
            {
                blockController.ResolveBlockedHit(request.IsGuardBreak);
            }

            if (healthSystem != null)
            {
                healthSystem.ApplyRawCalculatedDamage(result.FinalDamage);
            }
            else
            {
                _localHp = Mathf.Max(0f, _localHp - result.FinalDamage);
            }

            if (request.KnockbackForce > 0f && (!blocking || result.GuardBroken))
            {
                transform.position += request.HitDirection * (request.KnockbackForce * 0.16f);
            }

            if (CurrentHp <= 0f)
            {
                stateManager?.ForceSetState(CombatState.Dead);
                animationController?.TriggerDeath();
            }
            else if (!blocking)
            {
                stateManager?.TrySetState(CombatState.TakingDamage, 0.28f);
                animationController?.TriggerHitReaction();
            }

            OnDamageApplied?.Invoke(result);
            return result;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Cooldown/CooldownManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.CooldownManager,
    summary: 'Single-Update pooled cooldown tracker managing Skill 1-3, Heavy Attack, Dodge, and Ultimate without coroutine allocations.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Cooldown
{
    [DisallowMultipleComponent]
    public sealed class CooldownManager : MonoBehaviour
    {
        private struct CooldownEntry
        {
            public float Remaining;
            public float Duration;
        }

        private readonly Dictionary<string, CooldownEntry> _entries = new Dictionary<string, CooldownEntry>(12);
        private readonly List<string> _keysScratch = new List<string>(12);

        public event Action<string, float, float> OnCooldownUpdated;

        private void Update()
        {
            if (_entries.Count == 0) return;

            float dt = Time.deltaTime;
            _keysScratch.Clear();
            foreach (string key in _entries.Keys)
            {
                _keysScratch.Add(key);
            }

            for (int i = 0; i < _keysScratch.Count; i++)
            {
                string key = _keysScratch[i];
                CooldownEntry entry = _entries[key];
                entry.Remaining = Mathf.Max(0f, entry.Remaining - dt);
                if (entry.Remaining <= 0f)
                {
                    _entries.Remove(key);
                    OnCooldownUpdated?.Invoke(key, 0f, entry.Duration);
                }
                else
                {
                    _entries[key] = entry;
                    OnCooldownUpdated?.Invoke(key, entry.Remaining, entry.Duration);
                }
            }
        }

        public bool IsOnCooldown(string key)
        {
            return _entries.TryGetValue(key, out CooldownEntry entry) && entry.Remaining > 0.01f;
        }

        public float GetRemaining(string key)
        {
            return _entries.TryGetValue(key, out CooldownEntry entry) ? entry.Remaining : 0f;
        }

        public float GetNormalizedProgress(string key)
        {
            if (!_entries.TryGetValue(key, out CooldownEntry entry) || entry.Duration <= 0.001f) return 0f;
            return Mathf.Clamp01(entry.Remaining / entry.Duration);
        }

        public void StartCooldown(string key, float durationSeconds)
        {
            if (string.IsNullOrEmpty(key) || durationSeconds <= 0f) return;
            _entries[key] = new CooldownEntry { Remaining = durationSeconds, Duration = durationSeconds };
            OnCooldownUpdated?.Invoke(key, durationSeconds, durationSeconds);
        }

        public void ResetAllCooldowns()
        {
            _entries.Clear();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Effects/CameraShakeController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.CameraShakeController,
    summary: 'Android-safe subtle camera shake controller with capped amplitude and zero-allocation damping.',
    content: `using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    [DisallowMultipleComponent]
    public sealed class CameraShakeController : MonoBehaviour
    {
        [SerializeField] private float maxOffsetAmplitude = 0.25f;
        [SerializeField] private float frequency = 28f;

        private float _trauma;
        private float _duration;
        private float _elapsed;
        private Vector3 _baseLocalPosition;

        private void Awake()
        {
            _baseLocalPosition = transform.localPosition;
        }

        public void TriggerShake(float intensity, float durationSeconds)
        {
            _trauma = Mathf.Clamp01(Mathf.Max(_trauma, intensity));
            _duration = Mathf.Max(0.08f, durationSeconds);
            _elapsed = 0f;
        }

        private void LateUpdate()
        {
            if (_trauma <= 0.001f)
            {
                transform.localPosition = _baseLocalPosition;
                return;
            }

            _elapsed += Time.deltaTime;
            float fade = Mathf.Clamp01(1f - (_elapsed / _duration));
            float amp = _trauma * fade * maxOffsetAmplitude;

            float x = (Mathf.PerlinNoise(Time.time * frequency, 0f) - 0.5f) * 2f * amp;
            float y = (Mathf.PerlinNoise(0f, Time.time * frequency) - 0.5f) * 2f * amp;
            transform.localPosition = _baseLocalPosition + new Vector3(x, y, 0f);

            if (_elapsed >= _duration)
            {
                _trauma = 0f;
                transform.localPosition = _baseLocalPosition;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Effects/DamageNumberUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.DamageNumberUI,
    summary: 'Pooled floating damage number popup supporting Critical, Magic, Physical, True, and Blocked indicators.',
    content: `using TMPro;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    public sealed class DamageNumberUI : MonoBehaviour
    {
        [SerializeField] private TextMeshProUGUI valueText;
        [SerializeField] private float floatSpeed = 1.4f;
        [SerializeField] private float lifetime = 0.8f;

        private float _age;
        private Vector3 _worldOrigin;
        private Camera _mainCamera;
        private System.Action<DamageNumberUI> _onRecycle;

        public void Initialize(int damage, bool isCritical, Vector3 worldPos, Camera cam, System.Action<DamageNumberUI> onRecycle)
        {
            _worldOrigin = worldPos + new Vector3(Random.Range(-0.25f, 0.25f), 0.35f, Random.Range(-0.2f, 0.2f));
            _mainCamera = cam;
            _onRecycle = onRecycle;
            _age = 0f;

            if (valueText != null)
            {
                valueText.text = isCritical ? $"{damage}!" : damage.ToString();
                valueText.color = isCritical ? new Color(1f, 0.78f, 0.18f, 1f) : Color.white;
                valueText.fontSize = isCritical ? 34f : 26f;
            }

            gameObject.SetActive(true);
            UpdateScreenPosition();
        }

        private void Update()
        {
            _age += Time.deltaTime;
            _worldOrigin.y += floatSpeed * Time.deltaTime;
            UpdateScreenPosition();

            if (_age >= lifetime)
            {
                gameObject.SetActive(false);
                _onRecycle?.Invoke(this);
            }
        }

        private void UpdateScreenPosition()
        {
            if (_mainCamera == null) return;
            Vector3 screenPos = _mainCamera.WorldToScreenPoint(_worldOrigin);
            transform.position = screenPos;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Effects/HitEffectManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.HitEffectManager,
    summary: 'Object-pooled Hit Effect & Damage Number manager eliminating scene leaks and GC spikes on Android.',
    content: `using System.Collections.Generic;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    [DisallowMultipleComponent]
    public sealed class HitEffectManager : MonoBehaviour
    {
        [Header("Particle Prefabs")]
        [SerializeField] private ParticleSystem swordSlashPrefab;
        [SerializeField] private ParticleSystem magicImpactPrefab;
        [SerializeField] private ParticleSystem arrowImpactPrefab;
        [SerializeField] private ParticleSystem shadowSlashPrefab;
        [SerializeField] private ParticleSystem criticalHitPrefab;
        [SerializeField] private ParticleSystem heavyImpactPrefab;
        [SerializeField] private ParticleSystem ultimateImpactPrefab;

        [Header("Pooled Damage Numbers & Camera Shake")]
        [SerializeField] private DamageNumberUI damageNumberPrefab;
        [SerializeField] private Transform damageNumberCanvasParent;
        [SerializeField] private CameraShakeController cameraShakeController;
        [SerializeField] private int initialPoolPerEffect = 6;

        [Header("Audio")]
        [SerializeField] private AudioSource hitSfxSource;
        [SerializeField] private AudioClip normalHitClip;
        [SerializeField] private AudioClip criticalHitClip;

        private readonly Dictionary<CombatHitEffectType, Queue<ParticleSystem>> _particlePools =
            new Dictionary<CombatHitEffectType, Queue<ParticleSystem>>();
        private readonly Queue<DamageNumberUI> _damageNumberPool = new Queue<DamageNumberUI>();
        private Camera _mainCamera;

        private void Awake()
        {
            _mainCamera = Camera.main;
            WarmupPools();
        }

        private void Start()
        {
            CombatManager.Instance?.RegisterHitEffectManager(this);
        }

        private void WarmupPools()
        {
            WarmupEffect(CombatHitEffectType.SwordSlash, swordSlashPrefab);
            WarmupEffect(CombatHitEffectType.MagicImpact, magicImpactPrefab);
            WarmupEffect(CombatHitEffectType.ArrowImpact, arrowImpactPrefab);
            WarmupEffect(CombatHitEffectType.ShadowSlash, shadowSlashPrefab);
            WarmupEffect(CombatHitEffectType.CriticalHit, criticalHitPrefab);
            WarmupEffect(CombatHitEffectType.HeavyImpact, heavyImpactPrefab);
            WarmupEffect(CombatHitEffectType.UltimateImpact, ultimateImpactPrefab);

            if (damageNumberPrefab != null && damageNumberCanvasParent != null)
            {
                for (int i = 0; i < 16; i++)
                {
                    DamageNumberUI ui = Instantiate(damageNumberPrefab, damageNumberCanvasParent);
                    ui.gameObject.SetActive(false);
                    _damageNumberPool.Enqueue(ui);
                }
            }
        }

        private void WarmupEffect(CombatHitEffectType type, ParticleSystem prefab)
        {
            var queue = new Queue<ParticleSystem>();
            _particlePools[type] = queue;
            if (prefab == null) return;

            for (int i = 0; i < initialPoolPerEffect; i++)
            {
                ParticleSystem ps = Instantiate(prefab, transform);
                ps.gameObject.SetActive(false);
                queue.Enqueue(ps);
            }
        }

        public void SpawnHitEffect(CombatHitEffectType type, Vector3 worldPos, int damageAmount, bool isCritical)
        {
            if (_particlePools.TryGetValue(type, out Queue<ParticleSystem> pool) && pool.Count > 0)
            {
                ParticleSystem ps = pool.Dequeue();
                ps.transform.position = worldPos;
                ps.gameObject.SetActive(true);
                ps.Play(true);
                pool.Enqueue(ps);
            }

            if (hitSfxSource != null)
            {
                AudioClip clip = isCritical && criticalHitClip != null ? criticalHitClip : normalHitClip;
                if (clip != null) hitSfxSource.PlayOneShot(clip);
            }

            if (_damageNumberPool.Count > 0)
            {
                DamageNumberUI popup = _damageNumberPool.Dequeue();
                popup.Initialize(damageAmount, isCritical, worldPos, _mainCamera, item => _damageNumberPool.Enqueue(item));
            }
        }

        public void TriggerCameraShake(float intensity, float duration)
        {
            cameraShakeController?.TriggerShake(intensity, duration);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/UI/SkillCooldownUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.SkillCooldownUI,
    summary: 'UI radial fill and numeric countdown overlay bound to CooldownManager.',
    content: `using Laplace.Game.CombatSystem.Cooldown;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class SkillCooldownUI : MonoBehaviour
    {
        [SerializeField] private string cooldownKey = "Skill1";
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private Image radialOverlay;
        [SerializeField] private TextMeshProUGUI countdownText;
        [SerializeField] private Button actionButton;

        private void Awake()
        {
            if (cooldownManager != null)
            {
                cooldownManager.OnCooldownUpdated += HandleCooldownUpdated;
            }
        }

        private void OnDestroy()
        {
            if (cooldownManager != null)
            {
                cooldownManager.OnCooldownUpdated -= HandleCooldownUpdated;
            }
        }

        private void HandleCooldownUpdated(string key, float remaining, float duration)
        {
            if (key != cooldownKey) return;

            bool active = remaining > 0.01f;
            if (radialOverlay != null)
            {
                radialOverlay.fillAmount = active && duration > 0f ? remaining / duration : 0f;
            }

            if (countdownText != null)
            {
                countdownText.gameObject.SetActive(active);
                if (active) countdownText.text = remaining.ToString("0.0");
            }

            if (actionButton != null)
            {
                actionButton.interactable = !active;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/UI/TargetLockUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.TargetLockUI,
    summary: 'Screen-space target lock reticle and locked enemy health bar synced to TargetLockManager.',
    content: `using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Targeting;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class TargetLockUI : MonoBehaviour
    {
        [SerializeField] private TargetLockManager targetLockManager;
        [SerializeField] private RectTransform lockReticle;
        [SerializeField] private GameObject targetHudRoot;
        [SerializeField] private TextMeshProUGUI targetNameText;
        [SerializeField] private Image targetHpFill;

        private Camera _mainCamera;
        private DamageReceiver _current;

        private void Awake()
        {
            _mainCamera = Camera.main;
            if (targetLockManager != null)
            {
                targetLockManager.OnTargetChanged += HandleTargetChanged;
            }
            HandleTargetChanged(null);
        }

        private void OnDestroy()
        {
            if (targetLockManager != null)
            {
                targetLockManager.OnTargetChanged -= HandleTargetChanged;
            }
        }

        private void HandleTargetChanged(DamageReceiver target)
        {
            _current = target;
            bool visible = target != null && target.IsValidTarget;
            if (lockReticle != null) lockReticle.gameObject.SetActive(visible);
            if (targetHudRoot != null) targetHudRoot.SetActive(visible);
            if (visible && targetNameText != null) targetNameText.text = target.gameObject.name;
        }

        private void LateUpdate()
        {
            if (_current == null || !_current.IsValidTarget)
            {
                if (targetHudRoot != null && targetHudRoot.activeSelf) HandleTargetChanged(null);
                return;
            }

            if (targetHpFill != null)
            {
                targetHpFill.fillAmount = Mathf.Clamp01(_current.CurrentHp / Mathf.Max(1f, _current.MaxHp));
            }

            if (lockReticle != null && _mainCamera != null)
            {
                Vector3 pos = _mainCamera.WorldToScreenPoint(_current.transform.position + Vector3.up * 1.2f);
                lockReticle.position = pos;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/UI/TouchCombatController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.TouchCombatController,
    summary: 'Multi-touch Android Landscape virtual joystick and responsive combat button bindings with press animation.',
    content: `using Laplace.Game.CombatSystem.Core;
using UnityEngine;
using UnityEngine.EventSystems;

namespace Laplace.Game.CombatSystem.UI
{
    /// <summary>
    /// Multi-touch Android Landscape controller mapping virtual joystick drag + action buttons to CombatController.
    /// Supports configurable button scale/position presets.
    /// </summary>
    public sealed class TouchCombatController : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        [Header("Target Combat Controller")]
        [SerializeField] private CombatController combatController;

        [Header("Virtual Joystick")]
        [SerializeField] private RectTransform joystickBase;
        [SerializeField] private RectTransform joystickHandle;
        [SerializeField] private float joystickRadius = 72f;

        [Header("Responsive Layout")]
        [Range(0.75f, 1.35f)]
        [SerializeField] private float controlScale = 1f;
        [SerializeField] private RectTransform rightActionCluster;

        private Vector2 _joystickOrigin;
        private int _activePointerId = -1;

        private void Awake()
        {
            if (rightActionCluster != null)
            {
                rightActionCluster.localScale = Vector3.one * controlScale;
            }
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            if (_activePointerId != -1) return;
            _activePointerId = eventData.pointerId;
            if (joystickBase != null)
            {
                _joystickOrigin = joystickBase.position;
                UpdateJoystick(eventData.position);
            }
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (eventData.pointerId != _activePointerId) return;
            UpdateJoystick(eventData.position);
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId != _activePointerId) return;
            _activePointerId = -1;
            if (joystickHandle != null) joystickHandle.anchoredPosition = Vector2.zero;
            combatController?.SetMoveInput(Vector2.zero);
        }

        private void UpdateJoystick(Vector2 pointerPos)
        {
            Vector2 delta = Vector2.ClampMagnitude(pointerPos - _joystickOrigin, joystickRadius);
            if (joystickHandle != null) joystickHandle.anchoredPosition = delta;
            combatController?.SetMoveInput(delta / Mathf.Max(1f, joystickRadius));
        }

        public void OnBasicAttackPressed() => combatController?.RequestBasicAttack();
        public void OnHeavyAttackPressed() => combatController?.RequestHeavyAttack(false);
        public void OnDodgePressed() => combatController?.RequestDodge();
        public void OnBlockDown() => combatController?.SetBlockHeld(true);
        public void OnBlockUp() => combatController?.SetBlockHeld(false);
        public void OnTargetLockPressed() => combatController?.ToggleTargetLock();
        public void OnSwitchTargetPressed() => combatController?.SwitchTarget();
        public void OnSkill1Pressed() => combatController?.RequestSkill(0);
        public void OnSkill2Pressed() => combatController?.RequestSkill(1);
        public void OnSkill3Pressed() => combatController?.RequestSkill(2);
        public void OnUltimatePressed() => combatController?.RequestUltimate();
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/UI/CombatUIManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_SKILLS_DAMAGE_UI_GUIDS.CombatUIManager,
    summary: 'HUD manager updating HP, Mana, Stamina, Ultimate Energy, and Combo Counter in real time.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Attacks;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Ultimate;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class CombatUIManager : MonoBehaviour
    {
        [Header("Player Systems")]
        [SerializeField] private HealthSystem healthSystem;
        [SerializeField] private ManaSystem manaSystem;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private ComboAttack comboAttack;
        [SerializeField] private UltimateAttackController ultimateController;
        [SerializeField] private CombatStateManager stateManager;

        [Header("HUD Bars")]
        [SerializeField] private Image hpFill;
        [SerializeField] private Image manaFill;
        [SerializeField] private Image staminaFill;
        [SerializeField] private Image ultimateFill;

        [Header("Combo & State Labels")]
        [SerializeField] private TextMeshProUGUI comboText;
        [SerializeField] private TextMeshProUGUI stateText;

        private void OnEnable()
        {
            if (comboAttack != null)
            {
                comboAttack.OnComboStepStarted += HandleComboStarted;
                comboAttack.OnComboReset += HandleComboReset;
            }
            if (stateManager != null)
            {
                stateManager.OnStateChanged += HandleStateChanged;
            }
        }

        private void OnDisable()
        {
            if (comboAttack != null)
            {
                comboAttack.OnComboStepStarted -= HandleComboStarted;
                comboAttack.OnComboReset -= HandleComboReset;
            }
            if (stateManager != null)
            {
                stateManager.OnStateChanged -= HandleStateChanged;
            }
        }

        private void Update()
        {
            if (hpFill != null && healthSystem != null)
                hpFill.fillAmount = Mathf.Clamp01(healthSystem.CurrentHealth / Mathf.Max(1f, healthSystem.MaxHealth));
            if (manaFill != null && manaSystem != null)
                manaFill.fillAmount = Mathf.Clamp01(manaSystem.CurrentMana / Mathf.Max(1f, manaSystem.MaxMana));
            if (staminaFill != null && staminaSystem != null)
                staminaFill.fillAmount = Mathf.Clamp01(staminaSystem.CurrentStamina / Mathf.Max(1f, staminaSystem.MaxStamina));
            if (ultimateFill != null && ultimateController != null)
                ultimateFill.fillAmount = Mathf.Clamp01(ultimateController.CurrentEnergy / Mathf.Max(1f, ultimateController.RequiredEnergy));
        }

        private void HandleComboStarted(int count, string stepName)
        {
            if (comboText != null) comboText.text = $"{count} HIT · {stepName}";
        }

        private void HandleComboReset()
        {
            if (comboText != null) comboText.text = string.Empty;
        }

        private void HandleStateChanged(CombatState _, CombatState next)
        {
            if (stateText != null) stateText.text = next.ToString();
        }
    }
}
`,
  },
];
