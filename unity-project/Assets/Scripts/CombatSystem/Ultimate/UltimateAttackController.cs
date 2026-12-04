using System;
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
