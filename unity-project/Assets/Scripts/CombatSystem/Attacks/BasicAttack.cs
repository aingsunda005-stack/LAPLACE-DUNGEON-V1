using System;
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
