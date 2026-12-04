using System;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum MonsterAttackKind
    {
        BasicMelee,
        HeavyStrike,
        RangedBolt,
        AreaShockwave,
        BossUltimate
    }

    [Serializable]
    public struct MonsterAttackPatternConfig
    {
        public string patternId;
        public MonsterAttackKind attackKind;
        public string animatorTrigger;
        [Min(0.5f)] public float rangeMeters;
        [Range(30f, 360f)] public float arcDegrees;
        [Min(0.2f)] public float damageMultiplier;
        [Min(0.2f)] public float cooldownSeconds;
        [Min(0.15f)] public float telegraphDurationSeconds;
        public bool usesMagicDamage;
        public bool causesGuardBreak;
        public float knockbackForce;
        public GameObject projectilePrefab;
        public AudioClip attackSfx;
    }

    [CreateAssetMenu(
        fileName = "MonsterAttack_New",
        menuName = "Laplace/Monster System/Monster Attack Data")]
    public sealed class MonsterAttackData : ScriptableObject
    {
        public bool isRangedArchetype = false;
        public float preferredRangedDistance = 7.5f;
        public MonsterAttackPatternConfig[] attackPatterns = new MonsterAttackPatternConfig[1];
    }
}
