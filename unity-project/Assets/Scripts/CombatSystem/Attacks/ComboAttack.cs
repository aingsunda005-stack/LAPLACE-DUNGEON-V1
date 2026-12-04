using System;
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
