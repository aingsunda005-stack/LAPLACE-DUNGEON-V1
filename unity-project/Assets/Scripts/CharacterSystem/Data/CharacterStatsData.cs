using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterStatsData", menuName = "Laplace/Character System/Stats Data", order = 2)]
    public sealed class CharacterStatsData : ScriptableObject
    {
        [Header("Base Vitals (Level 1)")]
        [Min(1f)] public float baseMaxHP = 1400f;
        [Min(0f)] public float baseMaxMana = 180f;
        [Min(10f)] public float baseMaxStamina = 120f;

        [Header("Base Combat Attributes (Level 1)")]
        [Min(0f)] public float basePhysicalAttack = 145f;
        [Min(0f)] public float baseMagicAttack = 35f;
        [Min(0f)] public float baseDefense = 115f;
        [Range(0f, 100f)] public float baseCriticalRate = 14f;
        [Min(100f)] public float baseCriticalDamage = 155f;
        [Min(1f)] public float baseMovementSpeed = 5.4f;
        [Min(0.2f)] public float baseAttackSpeed = 1.0f;

        [Header("Regeneration (Per Second)")]
        [Min(0f)] public float hpRegenPerSecond = 8f;
        [Min(0f)] public float manaRegenPerSecond = 6f;
        [Min(0f)] public float staminaRegenPerSecond = 22f;
        [Min(0f)] public float staminaRegenDelaySeconds = 0.85f;

        [Header("Per-Level Growth Scaling")]
        public float hpPerLevel = 135f;
        public float manaPerLevel = 12f;
        public float staminaPerLevel = 4f;
        public float physicalAttackPerLevel = 14f;
        public float magicAttackPerLevel = 3f;
        public float defensePerLevel = 11f;
        public float critRatePerLevel = 0.25f;
    }
}
