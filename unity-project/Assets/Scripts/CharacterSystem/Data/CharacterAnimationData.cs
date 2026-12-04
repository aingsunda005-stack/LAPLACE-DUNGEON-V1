using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterAnimationData", menuName = "Laplace/Character System/Animation Data", order = 5)]
    public sealed class CharacterAnimationData : ScriptableObject
    {
        [Header("Animator Controller (Separate Per Class)")]
        public RuntimeAnimatorController animatorController;

        [Header("Locomotion BlendTree Thresholds")]
        public float walkSpeedThreshold = 1.8f;
        public float runSpeedThreshold = 4.6f;
        public float sprintSpeedThreshold = 7.2f;
        [Range(0.02f, 0.35f)] public float locomotionDampTime = 0.1f;

        [Header("Crossfade Transitions")]
        [Range(0.04f, 0.4f)] public float stateCrossFadeSeconds = 0.12f;

        [Header("Placeholder Clip References")]
        public AnimationClip idleClip;
        public AnimationClip walkClip;
        public AnimationClip runClip;
        public AnimationClip sprintClip;
        public AnimationClip jumpClip;
        public AnimationClip fallClip;
        public AnimationClip landingClip;
        public AnimationClip attackClip;
        public AnimationClip heavyAttackClip;
        public AnimationClip skill1Clip;
        public AnimationClip skill2Clip;
        public AnimationClip skill3Clip;
        public AnimationClip ultimateClip;
        public AnimationClip hitReactionClip;
        public AnimationClip deathClip;
    }
}
