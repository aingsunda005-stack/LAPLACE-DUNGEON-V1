using System;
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
