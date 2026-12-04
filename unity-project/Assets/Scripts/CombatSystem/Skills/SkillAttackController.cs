using Laplace.Game.CharacterSystem.Animation;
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
