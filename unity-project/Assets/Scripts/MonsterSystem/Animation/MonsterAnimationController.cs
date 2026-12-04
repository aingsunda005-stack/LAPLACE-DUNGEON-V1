using UnityEngine;

namespace Laplace.Game.MonsterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class MonsterAnimationController : MonoBehaviour
    {
        [SerializeField] private Animator animator;

        private static readonly int SpeedHash = Animator.StringToHash("MoveSpeed");
        private static readonly int DefendHash = Animator.StringToHash("IsDefending");
        private static readonly int HitHash = Animator.StringToHash("Hit");
        private static readonly int StaggerHash = Animator.StringToHash("Stagger");
        private static readonly int DeathHash = Animator.StringToHash("Die");
        private static readonly int PhaseHash = Animator.StringToHash("PhaseTransition");

        private void Awake()
        {
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (animator != null)
            {
                animator.cullingMode = AnimatorCullingMode.CullUpdateTransforms;
            }
        }

        public void SetMoveSpeed(float speed) => animator?.SetFloat(SpeedHash, speed, 0.1f, Time.deltaTime);
        public void SetDefending(bool defending) => animator?.SetBool(DefendHash, defending);
        public void TriggerAttack(string triggerName) => animator?.SetTrigger(string.IsNullOrEmpty(triggerName) ? "Attack" : triggerName);
        public void TriggerHitReaction() => animator?.SetTrigger(HitHash);
        public void TriggerStagger() => animator?.SetTrigger(StaggerHash);
        public void TriggerPhaseTransition() => animator?.SetTrigger(PhaseHash);
        public void TriggerDeath() => animator?.SetTrigger(DeathHash);
    }
}
