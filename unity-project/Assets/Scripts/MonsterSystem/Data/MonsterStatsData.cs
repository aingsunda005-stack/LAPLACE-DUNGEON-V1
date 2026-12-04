using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [CreateAssetMenu(
        fileName = "MonsterStats_New",
        menuName = "Laplace/Monster System/Monster Stats Data")]
    public sealed class MonsterStatsData : ScriptableObject
    {
        [Header("Vitals & Scaling")]
        [Min(10f)] public float maxHp = 460f;
        [Min(0f)] public float hpPerLevel = 45f;
        [Min(0f)] public float outOfCombatRegenPerSec = 6f;

        [Header("Offense & Defense")]
        [Min(1f)] public float attackPower = 68f;
        [Min(0f)] public float defense = 42f;
        [Range(0f, 0.9f)] public float flatDamageReduction = 0f;

        [Header("Defense & Resistances")]
        public bool canBlock = false;
        [Range(0f, 1f)] public float blockTriggerChance = 0.35f;
        [Range(0.1f, 0.85f)] public float blockMitigation = 0.6f;
        public bool canDodge = false;
        [Range(0f, 1f)] public float staggerResistance = 0.15f;
        [Range(0f, 1f)] public float knockbackResistance = 0.15f;
    }
}
