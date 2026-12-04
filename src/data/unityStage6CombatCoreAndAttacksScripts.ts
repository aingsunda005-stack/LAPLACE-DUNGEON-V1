import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE6_CORE_ATTACKS_GUIDS = {
  CombatProfileData: 'f6000000000000000000000000000001',
  CombatManager: 'f6000000000000000000000000000002',
  CombatStateManager: 'f6000000000000000000000000000003',
  CombatController: 'f6000000000000000000000000000004',
  BasicAttack: 'f6000000000000000000000000000005',
  HeavyAttack: 'f6000000000000000000000000000006',
  ComboAttack: 'f6000000000000000000000000000007',
  DodgeController: 'f6000000000000000000000000000008',
  BlockController: 'f6000000000000000000000000000009',
  TargetLockManager: 'f6000000000000000000000000000010',
  TargetDetection: 'f6000000000000000000000000000011',
} as const;

export const UNITY_STAGE6_COMBAT_CORE_ATTACKS_SCRIPTS: UnityFileRecord[] = [
  {
    path: 'Assets/Scripts/CombatSystem/Data/CombatProfileData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.CombatProfileData,
    summary: 'ScriptableObject defining per-class Basic/Heavy/Combo chains, Dodge i-frames, Block mitigation, and Cooldown defaults.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Data
{
    public enum CombatHitEffectType
    {
        SwordSlash,
        MagicImpact,
        ArrowImpact,
        ShadowSlash,
        CriticalHit,
        HeavyImpact,
        UltimateImpact
    }

    [Serializable]
    public struct ComboStepDefinition
    {
        public string stepName;
        public string animatorTrigger;
        [Range(0.5f, 3.0f)] public float damageMultiplier;
        [Min(0.15f)] public float durationSeconds;
        [Range(0f, 3f)] public float bonusRange;
        [Range(0f, 10f)] public float knockbackForce;
        public bool isFinisher;
    }

    [CreateAssetMenu(
        fileName = "CombatProfile_Class",
        menuName = "Laplace/Combat System/Class Combat Profile")]
    public sealed class CombatProfileData : ScriptableObject
    {
        [Header("Identity")]
        public string classId = "warrior";
        public bool usesMagicBasicAttack;
        public bool isRangedBasicAttack;
        public CombatHitEffectType basicHitEffect = CombatHitEffectType.SwordSlash;

        [Header("Basic & Combo Attack")]
        [Min(1f)] public float basicAttackRange = 3.1f;
        [Range(30f, 180f)] public float basicAttackArcDegrees = 115f;
        [Min(1f)] public float basicAttackBaseDamage = 46f;
        [Min(0.2f)] public float comboWindowSeconds = 0.85f;
        public ComboStepDefinition[] comboSteps = new ComboStepDefinition[3];

        [Header("Heavy Attack")]
        public string heavyAttackName = "Crushing Cleave";
        [Min(1f)] public float heavyDamageMultiplier = 2.15f;
        [Min(0f)] public float heavyStaminaCost = 26f;
        [Min(0.5f)] public float heavyCooldownSeconds = 3.5f;
        [Min(0.15f)] public float heavyChargeDuration = 0.48f;
        public bool heavyCausesGuardBreak = true;
        [Min(0f)] public float heavyKnockbackForce = 4.5f;

        [Header("Dodge System")]
        [Min(1f)] public float dodgeDistance = 3.8f;
        [Min(0.15f)] public float dodgeDuration = 0.34f;
        [Min(0.05f)] public float dodgeInvulnerableSeconds = 0.24f;
        [Min(0f)] public float dodgeStaminaCost = 22f;
        [Min(0.2f)] public float dodgeCooldownSeconds = 1.1f;
        public bool allowDodgeAttackCancel = true;

        [Header("Block System")]
        [Range(0.1f, 0.9f)] public float blockDamageReduction = 0.8f;
        [Min(0f)] public float blockStaminaDrainPerSecond = 4f;
        [Min(0f)] public float blockHitStaminaCost = 12f;
        public bool superiorGuardProfile = true;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Core/CombatStateManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.CombatStateManager,
    summary: 'Structured combat state machine preventing animation conflicts, enforcing Dodge cancels, and locking actions on Death.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Core
{
    public enum CombatState
    {
        Idle,
        Moving,
        Attacking,
        HeavyAttacking,
        Dodging,
        Blocking,
        CastingSkill,
        CastingUltimate,
        TakingDamage,
        Stunned,
        Dead
    }

    /// <summary>
    /// Centralized state authority for a combatant. Prevents conflicting actions and synchronizes Animator flags.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CombatStateManager : MonoBehaviour
    {
        [Header("Configuration")]
        [SerializeField] private bool allowDodgeCancelFromAttack = true;
        [SerializeField] private float hitReactionLockSeconds = 0.28f;

        public CombatState CurrentState { get; private set; } = CombatState.Idle;
        public float StateElapsed { get; private set; }
        public bool IsDead => CurrentState == CombatState.Dead;

        public event Action<CombatState, CombatState> OnStateChanged;

        private float _timedUnlockRemaining;

        private void Update()
        {
            StateElapsed += Time.deltaTime;
            if (_timedUnlockRemaining > 0f)
            {
                _timedUnlockRemaining -= Time.deltaTime;
                if (_timedUnlockRemaining <= 0f &&
                    (CurrentState == CombatState.TakingDamage || CurrentState == CombatState.Stunned))
                {
                    ForceSetState(CombatState.Idle);
                }
            }
        }

        public void SetDodgeCancelEnabled(bool enabled)
        {
            allowDodgeCancelFromAttack = enabled;
        }

        public bool CanTransitionTo(CombatState requested)
        {
            if (CurrentState == requested) return true;
            if (CurrentState == CombatState.Dead) return requested == CombatState.Idle;
            if (requested == CombatState.Dead || requested == CombatState.TakingDamage || requested == CombatState.Stunned)
                return true;

            if (CurrentState == CombatState.Stunned) return requested == CombatState.Idle;
            if (CurrentState == CombatState.TakingDamage) return requested == CombatState.Idle || requested == CombatState.Dodging;
            if (CurrentState == CombatState.Dodging) return requested == CombatState.Idle || requested == CombatState.Moving;
            if (CurrentState == CombatState.CastingUltimate) return requested == CombatState.Idle;

            if ((CurrentState == CombatState.Attacking ||
                 CurrentState == CombatState.HeavyAttacking ||
                 CurrentState == CombatState.CastingSkill) &&
                requested == CombatState.Dodging)
            {
                return allowDodgeCancelFromAttack;
            }

            if (CurrentState == CombatState.Attacking ||
                CurrentState == CombatState.HeavyAttacking ||
                CurrentState == CombatState.CastingSkill)
            {
                return requested == CombatState.Idle || requested == CombatState.Attacking;
            }

            return true;
        }

        public bool TrySetState(CombatState requested, float autoUnlockDuration = 0f)
        {
            if (!CanTransitionTo(requested)) return false;
            ForceSetState(requested, autoUnlockDuration);
            return true;
        }

        public void ForceSetState(CombatState next, float autoUnlockDuration = 0f)
        {
            CombatState previous = CurrentState;
            CurrentState = next;
            StateElapsed = 0f;

            if (next == CombatState.TakingDamage && autoUnlockDuration <= 0f)
            {
                _timedUnlockRemaining = hitReactionLockSeconds;
            }
            else
            {
                _timedUnlockRemaining = Mathf.Max(0f, autoUnlockDuration);
            }

            if (previous != next)
            {
                OnStateChanged?.Invoke(previous, next);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Core/CombatManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.CombatManager,
    summary: 'Persistent Stage 6 Combat coordinator linking Stage 4 CharacterManager, Stage 5 DungeonScene, and object pools.',
    content: `using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.CombatSystem.Effects;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Core
{
    /// <summary>
    /// Global Stage 6 Combat coordinator binding selected Stage 4 RPG class profiles to the active CombatController.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CombatManager : PersistentSingleton<CombatManager>
    {
        [Header("Class Combat Profiles")]
        [SerializeField] private List<CombatProfileData> classProfiles = new List<CombatProfileData>();

        [Header("Active Scene References")]
        [SerializeField] private CombatController activePlayerCombat;
        [SerializeField] private HitEffectManager hitEffectManager;

        private readonly Dictionary<string, CombatProfileData> _profileLookup =
            new Dictionary<string, CombatProfileData>();

        public CombatController ActivePlayerCombat => activePlayerCombat;
        public HitEffectManager HitEffects => hitEffectManager;

        protected override void Awake()
        {
            base.Awake();
            RebuildLookup();
        }

        private void RebuildLookup()
        {
            _profileLookup.Clear();
            for (int i = 0; i < classProfiles.Count; i++)
            {
                CombatProfileData profile = classProfiles[i];
                if (profile != null && !string.IsNullOrEmpty(profile.classId))
                {
                    _profileLookup[profile.classId.ToLowerInvariant()] = profile;
                }
            }
        }

        public CombatProfileData GetProfileForClass(string classId)
        {
            if (string.IsNullOrEmpty(classId)) return null;
            _profileLookup.TryGetValue(classId.ToLowerInvariant(), out CombatProfileData profile);
            return profile;
        }

        public void RegisterPlayerCombat(CombatController controller)
        {
            activePlayerCombat = controller;
            if (controller != null && CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterData != null)
            {
                string id = CharacterManager.Instance.ActiveCharacterData.characterId;
                CombatProfileData profile = GetProfileForClass(id);
                if (profile != null)
                {
                    controller.BindCombatProfile(profile);
                }
            }
        }

        public void RegisterHitEffectManager(HitEffectManager manager)
        {
            hitEffectManager = manager;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Core/CombatController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.CombatController,
    summary: 'Player combat facade uniting Stage 4 CharacterStats/Health/Mana/Stamina with Attacks, Dodge, Block, Skills, Ultimate, and TargetLock.',
    content: `using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Attacks;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.CombatSystem.Defense;
using Laplace.Game.CombatSystem.Skills;
using Laplace.Game.CombatSystem.Targeting;
using Laplace.Game.CombatSystem.Ultimate;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Core
{
    /// <summary>
    /// Attach to the Player RPG root alongside Stage 4 CharacterStats, HealthSystem, ManaSystem, and StaminaSystem.
    /// Routes all Android touch and keyboard/gamepad inputs through CombatStateManager.
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(CombatStateManager))]
    public sealed class CombatController : MonoBehaviour
    {
        [Header("Stage 4 Dependencies")]
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private HealthSystem healthSystem;
        [SerializeField] private ManaSystem manaSystem;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CharacterAnimationController animationController;

        [Header("Stage 6 Combat Modules")]
        [SerializeField] private CombatProfileData combatProfile;
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private BasicAttack basicAttack;
        [SerializeField] private HeavyAttack heavyAttack;
        [SerializeField] private ComboAttack comboAttack;
        [SerializeField] private DodgeController dodgeController;
        [SerializeField] private BlockController blockController;
        [SerializeField] private TargetLockManager targetLockManager;
        [SerializeField] private SkillAttackController skillAttackController;
        [SerializeField] private UltimateAttackController ultimateAttackController;

        [Header("Movement Input")]
        [SerializeField] private UnityEngine.CharacterController unityCharacterController;

        public CombatProfileData Profile => combatProfile;
        public CombatStateManager StateManager => stateManager;
        public CharacterStats Stats => characterStats;

        private Vector2 _moveInput;

        private void Awake()
        {
            if (stateManager == null) stateManager = GetComponent<CombatStateManager>();
            if (characterStats == null) characterStats = GetComponent<CharacterStats>();
            if (healthSystem == null) healthSystem = GetComponent<HealthSystem>();
            if (manaSystem == null) manaSystem = GetComponent<ManaSystem>();
            if (staminaSystem == null) staminaSystem = GetComponent<StaminaSystem>();
            if (animationController == null) animationController = GetComponent<CharacterAnimationController>();
            if (unityCharacterController == null) unityCharacterController = GetComponent<UnityEngine.CharacterController>();

            if (healthSystem != null)
            {
                healthSystem.OnDied += HandleDied;
            }

            if (combatProfile != null)
            {
                BindCombatProfile(combatProfile);
            }
        }

        private void Start()
        {
            if (CombatManager.HasInstance)
            {
                CombatManager.Instance.RegisterPlayerCombat(this);
            }
        }

        private void OnDestroy()
        {
            if (healthSystem != null)
            {
                healthSystem.OnDied -= HandleDied;
            }
        }

        public void BindCombatProfile(CombatProfileData profile)
        {
            combatProfile = profile;
            if (profile == null) return;

            stateManager.SetDodgeCancelEnabled(profile.allowDodgeAttackCancel);
            basicAttack?.Configure(profile);
            heavyAttack?.Configure(profile);
            comboAttack?.Configure(profile);
            dodgeController?.Configure(profile);
            blockController?.Configure(profile);
        }

        public void SetMoveInput(Vector2 input)
        {
            _moveInput = Vector2.ClampMagnitude(input, 1f);
            if (stateManager.IsDead) return;

            if (stateManager.CurrentState == CombatState.Idle && _moveInput.sqrMagnitude > 0.02f)
            {
                stateManager.TrySetState(CombatState.Moving);
            }
            else if (stateManager.CurrentState == CombatState.Moving && _moveInput.sqrMagnitude <= 0.02f)
            {
                stateManager.TrySetState(CombatState.Idle);
            }
        }

        private void Update()
        {
            if (stateManager.IsDead) return;

            if ((stateManager.CurrentState == CombatState.Idle || stateManager.CurrentState == CombatState.Moving) &&
                _moveInput.sqrMagnitude > 0.01f)
            {
                Vector3 moveDir = new Vector3(_moveInput.x, 0f, _moveInput.y).normalized;
                float speed = characterStats != null ? characterStats.MovementSpeed : 5.5f;
                if (unityCharacterController != null)
                {
                    unityCharacterController.SimpleMove(moveDir * speed);
                }

                if (targetLockManager != null && targetLockManager.HasTarget)
                {
                    targetLockManager.FaceLockedTarget(transform);
                }
                else
                {
                    Quaternion look = Quaternion.LookRotation(moveDir, Vector3.up);
                    transform.rotation = Quaternion.Slerp(transform.rotation, look, 14f * Time.deltaTime);
                }
            }
        }

        public void RequestBasicAttack()
        {
            if (stateManager.IsDead) return;
            if (targetLockManager != null && targetLockManager.HasTarget)
            {
                targetLockManager.FaceLockedTarget(transform);
            }

            if (comboAttack != null)
            {
                comboAttack.TriggerNextComboStep();
            }
            else
            {
                basicAttack?.ExecuteBasicAttack();
            }
        }

        public void RequestHeavyAttack(bool isChargingHeld = false)
        {
            if (stateManager.IsDead) return;
            heavyAttack?.TriggerHeavyAttack(isChargingHeld);
        }

        public void RequestDodge()
        {
            if (stateManager.IsDead) return;
            comboAttack?.ResetCombo();
            dodgeController?.TryDodge(_moveInput);
        }

        public void SetBlockHeld(bool held)
        {
            if (stateManager.IsDead) return;
            if (held)
            {
                comboAttack?.ResetCombo();
                blockController?.BeginBlock();
            }
            else
            {
                blockController?.EndBlock();
            }
        }

        public void ToggleTargetLock() => targetLockManager?.ToggleTargetLock();
        public void SwitchTarget() => targetLockManager?.SwitchTarget();

        public void RequestSkill(int slotIndex)
        {
            if (stateManager.IsDead) return;
            skillAttackController?.TryCastSkill(slotIndex);
        }

        public void RequestUltimate()
        {
            if (stateManager.IsDead) return;
            ultimateAttackController?.TryCastUltimate();
        }

        private void HandleDied()
        {
            comboAttack?.ResetCombo();
            blockController?.EndBlock();
            targetLockManager?.ClearTarget();
            stateManager.ForceSetState(CombatState.Dead);
            animationController?.TriggerDeath();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Attacks/BasicAttack.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.BasicAttack,
    summary: 'Class-specific Basic Attack handling Animator triggers, Animation Event hit windows, range/arc hit detection, VFX, and SFX.',
    content: `using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.CombatSystem.Effects;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Attacks
{
    /// <summary>
    /// Executes class-tailored basic attacks (Melee arc for Warrior/Rogue, Projectile/Ray for Mage/Archer).
    /// Bind OnAttackHitFrame() to an Animator Animation Event for frame-accurate damage application.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class BasicAttack : MonoBehaviour
    {
        [Header("Dependencies")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private CharacterAnimationController animationController;
        [SerializeField] private CombatProfileData profile;

        [Header("Hit Detection")]
        [SerializeField] private LayerMask enemyLayerMask = ~0;
        [SerializeField] private Transform attackOrigin;
        [SerializeField] private AudioSource sfxSource;
        [SerializeField] private AudioClip[] attackClips;

        private readonly Collider[] _overlapBuffer = new Collider[16];
        private int _pendingStepIndex;
        private float _pendingMultiplier = 1f;
        private float _pendingBonusRange;
        private float _pendingKnockback = 1.2f;
        private string _activeHitEventId;
        private bool _hitAppliedThisSwing;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        public bool ExecuteBasicAttack(float damageMultiplier = 1f, string animatorTrigger = "Attack", int stepIndex = 0, float bonusRange = 0f, float knockback = 1.2f)
        {
            if (profile == null || stateManager == null) return false;
            if (!stateManager.TrySetState(CombatState.Attacking)) return false;

            _pendingStepIndex = stepIndex;
            _pendingMultiplier = damageMultiplier;
            _pendingBonusRange = bonusRange;
            _pendingKnockback = knockback;
            _activeHitEventId = $"basic_{GetInstanceID()}_{Time.frameCount}_{Guid.NewGuid():N}";
            _hitAppliedThisSwing = false;

            if (animationController != null)
            {
                animationController.SetAttackSpeed(characterStats != null ? characterStats.AttackSpeed : 1f);
                animationController.TriggerAttack();
            }

            if (sfxSource != null && attackClips != null && attackClips.Length > 0)
            {
                AudioClip clip = attackClips[Mathf.Clamp(stepIndex, 0, attackClips.Length - 1)];
                if (clip != null) sfxSource.PlayOneShot(clip);
            }

            return true;
        }

        /// <summary>
        /// Invoked by Unity Animation Event at the exact weapon/projectile impact frame.
        /// </summary>
        public void OnAttackHitFrame()
        {
            if (_hitAppliedThisSwing || profile == null || stateManager.IsDead) return;
            _hitAppliedThisSwing = true;

            Vector3 origin = attackOrigin != null ? attackOrigin.position : transform.position + Vector3.up * 1.1f;
            float range = profile.basicAttackRange + _pendingBonusRange;
            int hitCount = Physics.OverlapSphereNonAlloc(origin, range, _overlapBuffer, enemyLayerMask, QueryTriggerInteraction.Ignore);

            float minDot = Mathf.Cos((profile.basicAttackArcDegrees * 0.5f) * Mathf.Deg2Rad);
            bool anyHit = false;

            for (int i = 0; i < hitCount; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null || col.transform == transform) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                Vector3 toTarget = col.transform.position - transform.position;
                toTarget.y = 0f;
                float dist = toTarget.magnitude;
                if (dist > 0.5f && Vector3.Dot(transform.forward, toTarget / dist) < minDot)
                {
                    continue;
                }

                DamageRequest request = new DamageRequest
                {
                    HitEventId = $"{_activeHitEventId}_{receiver.GetInstanceID()}",
                    Attacker = gameObject,
                    BaseDamage = profile.basicAttackBaseDamage,
                    PhysicalAttack = characterStats != null ? characterStats.PhysicalAttack : 100f,
                    MagicAttack = characterStats != null ? characterStats.MagicAttack : 40f,
                    DamageMultiplier = _pendingMultiplier,
                    UsesMagic = profile.usesMagicBasicAttack,
                    CriticalRate = characterStats != null ? characterStats.CriticalRate : 15f,
                    CriticalDamage = characterStats != null ? characterStats.CriticalDamage : 150f,
                    KnockbackForce = _pendingKnockback,
                    HitDirection = dist > 0.01f ? toTarget / dist : transform.forward,
                    EffectType = profile.basicHitEffect
                };

                DamageResult result = DamageCalculator.ApplyDamageToReceiver(request, receiver);
                if (result.Applied)
                {
                    anyHit = true;
                    CombatManager.Instance?.HitEffects?.SpawnHitEffect(
                        result.IsCritical ? CombatHitEffectType.CriticalHit : profile.basicHitEffect,
                        col.ClosestPoint(origin),
                        result.FinalDamage,
                        result.IsCritical);
                }
            }

            if (anyHit && _pendingStepIndex >= 2)
            {
                CombatManager.Instance?.HitEffects?.TriggerCameraShake(0.18f, 0.14f);
            }
        }

        /// <summary>
        /// Invoked by Unity Animation Event at the end of the attack clip.
        /// </summary>
        public void OnAttackAnimationFinished()
        {
            if (stateManager.CurrentState == CombatState.Attacking)
            {
                stateManager.TrySetState(CombatState.Idle);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Attacks/HeavyAttack.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.HeavyAttack,
    summary: 'Stamina-gated Heavy Attack with optional charge multiplier, cooldown enforcement, guard-break flag, and impact VFX.',
    content: `using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Attacks
{
    [DisallowMultipleComponent]
    public sealed class HeavyAttack : MonoBehaviour
    {
        public const string CooldownKey = "HeavyAttack";

        [Header("Dependencies")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private CharacterAnimationController animationController;
        [SerializeField] private CombatProfileData profile;
        [SerializeField] private LayerMask enemyLayerMask = ~0;

        [Header("VFX & Audio")]
        [SerializeField] private ParticleSystem chargeAuraVfx;
        [SerializeField] private AudioSource sfxSource;
        [SerializeField] private AudioClip heavySwingClip;

        private readonly Collider[] _overlapBuffer = new Collider[16];
        private bool _isCharging;
        private float _chargeTimer;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        public bool TriggerHeavyAttack(bool holdToCharge = false)
        {
            if (profile == null || stateManager == null) return false;
            if (cooldownManager != null && cooldownManager.IsOnCooldown(CooldownKey)) return false;
            if (staminaSystem != null && staminaSystem.CurrentStamina < profile.heavyStaminaCost) return false;
            if (!stateManager.TrySetState(CombatState.HeavyAttacking)) return false;

            if (holdToCharge)
            {
                _isCharging = true;
                _chargeTimer = 0f;
                chargeAuraVfx?.Play();
                return true;
            }

            ReleaseHeavyStrike(1f);
            return true;
        }

        private void Update()
        {
            if (!_isCharging || profile == null) return;
            _chargeTimer += Time.deltaTime;
            if (_chargeTimer >= profile.heavyChargeDuration)
            {
                _isCharging = false;
                chargeAuraVfx?.Stop();
                ReleaseHeavyStrike(1.25f);
            }
        }

        public void ReleaseHeavyStrike(float chargeBonusMultiplier = 1f)
        {
            if (profile == null) return;
            if (staminaSystem != null && !staminaSystem.TryConsumeStamina(profile.heavyStaminaCost))
            {
                stateManager.TrySetState(CombatState.Idle);
                return;
            }

            cooldownManager?.StartCooldown(CooldownKey, profile.heavyCooldownSeconds);
            animationController?.TriggerHeavyAttack();
            if (sfxSource != null && heavySwingClip != null) sfxSource.PlayOneShot(heavySwingClip);

            ApplyHeavyImpact(chargeBonusMultiplier);
        }

        public void ApplyHeavyImpact(float chargeBonusMultiplier = 1f)
        {
            float radius = profile.basicAttackRange + 1.15f;
            int hitCount = Physics.OverlapSphereNonAlloc(transform.position + transform.forward * 1.4f, radius, _overlapBuffer, enemyLayerMask);
            string baseEventId = $"heavy_{GetInstanceID()}_{Time.frameCount}_{Guid.NewGuid():N}";

            for (int i = 0; i < hitCount; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null || col.transform == transform) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                Vector3 dir = (col.transform.position - transform.position);
                dir.y = 0f;
                if (dir.sqrMagnitude > 0.001f) dir.Normalize();

                DamageRequest req = new DamageRequest
                {
                    HitEventId = $"{baseEventId}_{receiver.GetInstanceID()}",
                    Attacker = gameObject,
                    BaseDamage = profile.basicAttackBaseDamage * 1.35f,
                    PhysicalAttack = characterStats != null ? characterStats.PhysicalAttack : 100f,
                    MagicAttack = characterStats != null ? characterStats.MagicAttack : 40f,
                    DamageMultiplier = profile.heavyDamageMultiplier * chargeBonusMultiplier,
                    UsesMagic = profile.usesMagicBasicAttack,
                    CriticalRate = characterStats != null ? characterStats.CriticalRate : 15f,
                    CriticalDamage = characterStats != null ? characterStats.CriticalDamage : 150f,
                    IsGuardBreak = profile.heavyCausesGuardBreak,
                    KnockbackForce = profile.heavyKnockbackForce,
                    HitDirection = dir,
                    EffectType = CombatHitEffectType.HeavyImpact
                };

                DamageResult res = DamageCalculator.ApplyDamageToReceiver(req, receiver);
                if (res.Applied)
                {
                    CombatManager.Instance?.HitEffects?.SpawnHitEffect(
                        CombatHitEffectType.HeavyImpact,
                        col.transform.position + Vector3.up * 1.1f,
                        res.FinalDamage,
                        res.IsCritical);
                }
            }

            CombatManager.Instance?.HitEffects?.TriggerCameraShake(0.26f, 0.2f);
        }

        public void OnHeavyAttackFinished()
        {
            if (stateManager.CurrentState == CombatState.HeavyAttacking)
            {
                stateManager.TrySetState(CombatState.Idle);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Attacks/ComboAttack.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.ComboAttack,
    summary: '3-step class combo chain tracker with input buffering, timing window, finisher bonus, and auto-reset on Dodge/Hit.',
    content: `using System;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Attacks
{
    [DisallowMultipleComponent]
    public sealed class ComboAttack : MonoBehaviour
    {
        [SerializeField] private BasicAttack basicAttack;
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CombatProfileData profile;

        public int CurrentStepIndex { get; private set; }
        public int ComboCounter { get; private set; }
        public float WindowRemaining { get; private set; }

        public event Action<int, string> OnComboStepStarted;
        public event Action OnComboReset;

        private float _attackLockRemaining;
        private bool _bufferedNextInput;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        private void Awake()
        {
            if (stateManager != null)
            {
                stateManager.OnStateChanged += HandleCombatStateChanged;
            }
        }

        private void OnDestroy()
        {
            if (stateManager != null)
            {
                stateManager.OnStateChanged -= HandleCombatStateChanged;
            }
        }

        private void Update()
        {
            if (_attackLockRemaining > 0f)
            {
                _attackLockRemaining -= Time.deltaTime;
                if (_attackLockRemaining <= 0f)
                {
                    basicAttack?.OnAttackAnimationFinished();
                    if (_bufferedNextInput)
                    {
                        _bufferedNextInput = false;
                        ExecuteNextStepInternal();
                    }
                }
            }

            if (WindowRemaining > 0f)
            {
                WindowRemaining -= Time.deltaTime;
                if (WindowRemaining <= 0f)
                {
                    ResetCombo();
                }
            }
        }

        public void TriggerNextComboStep()
        {
            if (profile == null || profile.comboSteps == null || profile.comboSteps.Length == 0) return;

            if (_attackLockRemaining > 0.04f)
            {
                _bufferedNextInput = true;
                return;
            }

            ExecuteNextStepInternal();
        }

        private void ExecuteNextStepInternal()
        {
            int nextIndex = WindowRemaining > 0f && ComboCounter > 0
                ? (CurrentStepIndex + 1) % profile.comboSteps.Length
                : 0;

            ComboStepDefinition step = profile.comboSteps[nextIndex];
            if (basicAttack != null && basicAttack.ExecuteBasicAttack(
                    step.damageMultiplier,
                    step.animatorTrigger,
                    nextIndex,
                    step.bonusRange,
                    step.knockbackForce))
            {
                CurrentStepIndex = nextIndex;
                ComboCounter = nextIndex == 0 && WindowRemaining <= 0f ? 1 : ComboCounter + 1;
                _attackLockRemaining = Mathf.Max(0.15f, step.durationSeconds);
                WindowRemaining = _attackLockRemaining + profile.comboWindowSeconds;
                OnComboStepStarted?.Invoke(ComboCounter, step.stepName);
            }
        }

        public void ResetCombo()
        {
            if (ComboCounter == 0 && CurrentStepIndex == 0) return;
            CurrentStepIndex = 0;
            ComboCounter = 0;
            WindowRemaining = 0f;
            _bufferedNextInput = false;
            OnComboReset?.Invoke();
        }

        private void HandleCombatStateChanged(CombatState prev, CombatState next)
        {
            if (next == CombatState.Dodging || next == CombatState.TakingDamage ||
                next == CombatState.Stunned || next == CombatState.Dead)
            {
                _attackLockRemaining = 0f;
                ResetCombo();
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Defense/DodgeController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.DodgeController,
    summary: 'Stamina-gated directional Dodge with configurable i-frames, cooldown, and wall/obstacle collision prevention.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Defense
{
    [DisallowMultipleComponent]
    public sealed class DodgeController : MonoBehaviour
    {
        public const string CooldownKey = "Dodge";

        [Header("Dependencies")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private UnityEngine.CharacterController characterController;
        [SerializeField] private Animator animator;
        [SerializeField] private CombatProfileData profile;

        [Header("Collision Safety")]
        [SerializeField] private LayerMask solidObstacleMask = ~0;
        [SerializeField] private float capsuleProbeRadius = 0.42f;

        public bool IsInvulnerable { get; private set; }

        private Vector3 _dodgeDirection;
        private float _dodgeRemaining;
        private float _iframeRemaining;
        private float _dodgeSpeed;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        public bool TryDodge(Vector2 moveInput)
        {
            if (profile == null || stateManager == null) return false;
            if (cooldownManager != null && cooldownManager.IsOnCooldown(CooldownKey)) return false;
            if (staminaSystem != null && !staminaSystem.TryConsumeStamina(profile.dodgeStaminaCost)) return false;
            if (!stateManager.TrySetState(CombatState.Dodging)) return false;

            _dodgeDirection = moveInput.sqrMagnitude > 0.04f
                ? new Vector3(moveInput.x, 0f, moveInput.y).normalized
                : transform.forward;

            transform.rotation = Quaternion.LookRotation(_dodgeDirection, Vector3.up);
            _dodgeRemaining = Mathf.Max(0.12f, profile.dodgeDuration);
            _iframeRemaining = Mathf.Clamp(profile.dodgeInvulnerableSeconds, 0f, _dodgeRemaining);
            _dodgeSpeed = profile.dodgeDistance / _dodgeRemaining;
            IsInvulnerable = _iframeRemaining > 0f;

            cooldownManager?.StartCooldown(CooldownKey, profile.dodgeCooldownSeconds);
            animator?.SetTrigger("Dodge");
            return true;
        }

        private void Update()
        {
            if (stateManager.CurrentState != CombatState.Dodging)
            {
                IsInvulnerable = false;
                return;
            }

            float dt = Time.deltaTime;
            _dodgeRemaining -= dt;
            if (_iframeRemaining > 0f)
            {
                _iframeRemaining -= dt;
                IsInvulnerable = _iframeRemaining > 0f;
            }

            float stepDistance = _dodgeSpeed * dt;
            Vector3 origin = transform.position + Vector3.up * 0.9f;
            if (!Physics.SphereCast(origin, capsuleProbeRadius, _dodgeDirection, out _, stepDistance + 0.12f, solidObstacleMask, QueryTriggerInteraction.Ignore))
            {
                if (characterController != null)
                {
                    characterController.Move(_dodgeDirection * stepDistance);
                }
                else
                {
                    transform.position += _dodgeDirection * stepDistance;
                }
            }

            if (_dodgeRemaining <= 0f)
            {
                IsInvulnerable = false;
                stateManager.TrySetState(CombatState.Idle);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Defense/BlockController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.BlockController,
    summary: 'Active Block guard mitigation with Warrior shield advantage, stamina drain, and Guard Break state transitions.',
    content: `using System;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Defense
{
    [DisallowMultipleComponent]
    public sealed class BlockController : MonoBehaviour
    {
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private Animator animator;
        [SerializeField] private ParticleSystem blockSparkVfx;
        [SerializeField] private CombatProfileData profile;

        public bool IsBlocking => stateManager != null && stateManager.CurrentState == CombatState.Blocking;
        public float DamageReduction => profile != null ? profile.blockDamageReduction : 0.6f;

        public event Action OnGuardBroken;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        public bool BeginBlock()
        {
            if (profile == null || stateManager == null) return false;
            if (staminaSystem != null && staminaSystem.CurrentStamina < profile.blockHitStaminaCost) return false;
            if (!stateManager.TrySetState(CombatState.Blocking)) return false;

            animator?.SetBool("IsBlocking", true);
            return true;
        }

        public void EndBlock()
        {
            animator?.SetBool("IsBlocking", false);
            if (stateManager != null && stateManager.CurrentState == CombatState.Blocking)
            {
                stateManager.TrySetState(CombatState.Idle);
            }
        }

        private void Update()
        {
            if (!IsBlocking || profile == null || staminaSystem == null) return;

            float drain = profile.blockStaminaDrainPerSecond * Time.deltaTime;
            if (!staminaSystem.TryConsumeStamina(drain))
            {
                TriggerGuardBreak();
            }
        }

        public bool ResolveBlockedHit(bool isGuardBreakAttack)
        {
            if (!IsBlocking || profile == null) return false;

            blockSparkVfx?.Play();
            if (isGuardBreakAttack || (staminaSystem != null && !staminaSystem.TryConsumeStamina(profile.blockHitStaminaCost)))
            {
                TriggerGuardBreak();
                return false;
            }

            return true;
        }

        public void TriggerGuardBreak()
        {
            animator?.SetBool("IsBlocking", false);
            animator?.SetTrigger("GuardBreak");
            stateManager?.TrySetState(CombatState.Stunned, 0.85f);
            OnGuardBroken?.Invoke();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Targeting/TargetDetection.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.TargetDetection,
    summary: 'Zero-GC Android-optimized Physics.OverlapSphereNonAlloc target scanner scoring enemies by distance and camera view angle.',
    content: `using Laplace.Game.CombatSystem.Damage;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Targeting
{
    [DisallowMultipleComponent]
    public sealed class TargetDetection : MonoBehaviour
    {
        [Header("Detection Tuning")]
        [SerializeField] private LayerMask targetLayers = ~0;
        [SerializeField] private float detectionRadius = 18f;
        [SerializeField] private float viewWeight = 6f;

        private readonly Collider[] _buffer = new Collider[24];

        public DamageReceiver FindBestTarget(Vector3 origin, Vector3 forward, DamageReceiver exclude = null)
        {
            int count = Physics.OverlapSphereNonAlloc(origin, detectionRadius, _buffer, targetLayers, QueryTriggerInteraction.Ignore);
            DamageReceiver best = null;
            float bestScore = float.MaxValue;

            Vector3 flatForward = new Vector3(forward.x, 0f, forward.z).normalized;
            if (flatForward.sqrMagnitude < 0.001f) flatForward = Vector3.forward;

            for (int i = 0; i < count; i++)
            {
                Collider col = _buffer[i];
                if (col == null) continue;
                if (!col.TryGetComponent(out DamageReceiver candidate)) continue;
                if (!candidate.IsValidTarget || candidate == exclude) continue;

                Vector3 delta = candidate.transform.position - origin;
                delta.y = 0f;
                float dist = delta.magnitude;
                if (dist > detectionRadius) continue;

                float dot = dist > 0.01f ? Vector3.Dot(flatForward, delta / dist) : 1f;
                float score = dist + (1f - dot) * viewWeight;
                if (score < bestScore)
                {
                    bestScore = score;
                    best = candidate;
                }
            }

            return best;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CombatSystem/Targeting/TargetLockManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE6_CORE_ATTACKS_GUIDS.TargetLockManager,
    summary: 'Target Lock controller handling lock-on selection, target switching, smooth camera focus, and distance/death auto-unlock.',
    content: `using System;
using Laplace.Game.CombatSystem.Damage;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Targeting
{
    [DisallowMultipleComponent]
    public sealed class TargetLockManager : MonoBehaviour
    {
        [Header("Dependencies")]
        [SerializeField] private TargetDetection targetDetection;
        [SerializeField] private Transform cameraPivot;
        [SerializeField] private float maxUnlockDistance = 22f;
        [SerializeField] private float cameraFollowSpeed = 8f;

        public DamageReceiver LockedTarget { get; private set; }
        public bool HasTarget => LockedTarget != null && LockedTarget.IsValidTarget;

        public event Action<DamageReceiver> OnTargetChanged;

        private void Update()
        {
            if (LockedTarget == null) return;

            float dist = Vector3.Distance(transform.position, LockedTarget.transform.position);
            if (!LockedTarget.IsValidTarget || dist > maxUnlockDistance)
            {
                ClearTarget();
                return;
            }

            if (cameraPivot != null)
            {
                Vector3 lookDir = LockedTarget.transform.position - cameraPivot.position;
                lookDir.y = 0f;
                if (lookDir.sqrMagnitude > 0.01f)
                {
                    Quaternion desired = Quaternion.LookRotation(lookDir, Vector3.up);
                    cameraPivot.rotation = Quaternion.Slerp(cameraPivot.rotation, desired, cameraFollowSpeed * Time.deltaTime);
                }
            }
        }

        public void ToggleTargetLock()
        {
            if (HasTarget)
            {
                ClearTarget();
                return;
            }

            Vector3 fwd = cameraPivot != null ? cameraPivot.forward : transform.forward;
            DamageReceiver best = targetDetection != null
                ? targetDetection.FindBestTarget(transform.position, fwd)
                : null;
            SetTarget(best);
        }

        public void SwitchTarget()
        {
            if (!HasTarget || targetDetection == null)
            {
                ToggleTargetLock();
                return;
            }

            Vector3 fwd = cameraPivot != null ? cameraPivot.forward : transform.forward;
            DamageReceiver next = targetDetection.FindBestTarget(transform.position, fwd, LockedTarget);
            if (next != null)
            {
                SetTarget(next);
            }
        }

        public void SetTarget(DamageReceiver target)
        {
            LockedTarget = target;
            OnTargetChanged?.Invoke(LockedTarget);
        }

        public void ClearTarget()
        {
            if (LockedTarget == null) return;
            LockedTarget = null;
            OnTargetChanged?.Invoke(null);
        }

        public void FaceLockedTarget(Transform actor)
        {
            if (!HasTarget || actor == null) return;
            Vector3 dir = LockedTarget.transform.position - actor.position;
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f)
            {
                actor.rotation = Quaternion.Slerp(actor.rotation, Quaternion.LookRotation(dir), 16f * Time.deltaTime);
            }
        }
    }
}
`,
  },
];
