using System;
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
