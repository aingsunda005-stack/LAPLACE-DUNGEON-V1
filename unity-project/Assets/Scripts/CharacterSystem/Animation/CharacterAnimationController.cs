using Laplace.Game.CharacterSystem.Data;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class CharacterAnimationController : MonoBehaviour
    {
        private static readonly int MoveSpeedHash = Animator.StringToHash("MoveSpeed");
        private static readonly int IsGroundedHash = Animator.StringToHash("IsGrounded");
        private static readonly int VerticalVelHash = Animator.StringToHash("VerticalVelocity");
        private static readonly int AttackHash = Animator.StringToHash("Attack");
        private static readonly int HeavyAttackHash = Animator.StringToHash("HeavyAttack");
        private static readonly int Skill1Hash = Animator.StringToHash("Skill1");
        private static readonly int Skill2Hash = Animator.StringToHash("Skill2");
        private static readonly int Skill3Hash = Animator.StringToHash("Skill3");
        private static readonly int UltimateHash = Animator.StringToHash("Ultimate");
        private static readonly int HitReactionHash = Animator.StringToHash("HitReaction");
        private static readonly int DeathHash = Animator.StringToHash("Death");
        private static readonly int DodgeHash = Animator.StringToHash("Dodge");

        [SerializeField] private Animator animator;
        [SerializeField] private CharacterAnimatorManager animatorManager;

        private CharacterAnimationData _animData;
        private bool _lobbyIdleOnly;

        private void Awake()
        {
            animator ??= GetComponentInChildren<Animator>();
            animatorManager ??= GetComponent<CharacterAnimatorManager>();
        }

        public void Initialize(CharacterData data, bool isLobbyPreview)
        {
            _lobbyIdleOnly = isLobbyPreview;
            _animData = data != null ? data.animationData : null;

            if (animator != null && data != null)
            {
                animatorManager?.AssignAnimatorController(animator, data.ResolveAnimatorController());
                animator.SetFloat(MoveSpeedHash, 0f);
                animator.SetBool(IsGroundedHash, true);
                animator.CrossFadeInFixedTime("Idle", 0.1f);
            }
        }

        public void UpdateLocomotion(float speed, bool isGrounded, float verticalVelocity = 0f)
        {
            if (_lobbyIdleOnly || animator == null) return;
            float damp = _animData != null ? _animData.locomotionDampTime : 0.1f;
            animator.SetFloat(MoveSpeedHash, Mathf.Max(0f, speed), damp, Time.deltaTime);
            animator.SetBool(IsGroundedHash, isGrounded);
            animator.SetFloat(VerticalVelHash, verticalVelocity);
        }

        public void TriggerBasicAttack(bool heavy) => animator?.SetTrigger(heavy ? HeavyAttackHash : AttackHash);
        public void TriggerDodgeDash() => animator?.SetTrigger(DodgeHash);
        public void TriggerHitReaction() => animator?.SetTrigger(HitReactionHash);
        public void TriggerDeath() => animator?.SetTrigger(DeathHash);

        public void TriggerSkillAnimation(int slotIndex, string customTrigger)
        {
            if (animator == null) return;
            if (!string.IsNullOrEmpty(customTrigger))
            {
                animator.SetTrigger(customTrigger);
                return;
            }
            int hash = slotIndex == 0 ? Skill1Hash : slotIndex == 1 ? Skill2Hash : Skill3Hash;
            animator.SetTrigger(hash);
        }

        public void TriggerUltimate(string triggerName)
        {
            if (animator == null) return;
            animator.SetTrigger(string.IsNullOrEmpty(triggerName) ? UltimateHash : Animator.StringToHash(triggerName));
        }

        // Invoked via Unity Animation Events on attack/skill/landing keyframes
        public void OnAnimationHitWindowEvent() { }
        public void OnAnimationFootstepEvent() { }
    }
}
