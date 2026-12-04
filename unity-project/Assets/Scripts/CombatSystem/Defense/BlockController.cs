using System;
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
