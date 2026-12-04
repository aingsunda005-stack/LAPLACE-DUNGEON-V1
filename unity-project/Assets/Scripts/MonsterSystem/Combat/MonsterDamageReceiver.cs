using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.MonsterSystem.AI;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Combat
{
    [DisallowMultipleComponent]
    public sealed class MonsterDamageReceiver : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterStats stats;
        [SerializeField] private MonsterHealthSystem healthSystem;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private MonsterCombatController combatController;
        [SerializeField] private MonsterAnimationController animationController;

        public bool IsValidTarget => gameObject.activeInHierarchy && healthSystem != null && !healthSystem.IsDead;

        public DamageResult ReceiveCombatHit(DamageRequest request)
        {
            if (!IsValidTarget)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            float def = stats != null ? stats.Defense : 40f;
            bool blocking = defenseAI != null && defenseAI.IsBlocking;
            float reduction = defenseAI != null ? defenseAI.BlockDamageReduction : 0.6f;
            bool invuln = defenseAI != null && defenseAI.IsInvulnerable;

            DamageResult result = DamageCalculator.CalculateDamage(request, def, blocking, reduction, invuln);
            if (!result.Applied) return result;

            if (result.GuardBroken)
            {
                defenseAI?.HandleGuardBroken();
            }
            else if (!blocking && stateMachine != null && (defenseAI == null || defenseAI.StaggerResistance < 0.5f))
            {
                stateMachine.TrySetState(MonsterAIState.TakingDamage, 0.22f);
                animationController?.TriggerHitReaction();
            }

            if (combatController != null && request.KnockbackForce > 0f)
            {
                combatController.ApplyKnockback(
                    request.HitDirection,
                    request.KnockbackForce,
                    defenseAI != null ? defenseAI.KnockbackResistance : 0f);
            }

            healthSystem.ApplyDamage(result.FinalDamage, result.IsCritical);
            return result;
        }
    }
}
