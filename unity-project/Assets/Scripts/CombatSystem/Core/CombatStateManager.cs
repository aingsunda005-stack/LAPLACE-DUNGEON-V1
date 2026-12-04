using System;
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
