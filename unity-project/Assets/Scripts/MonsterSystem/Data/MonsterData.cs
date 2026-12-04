using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum MonsterTier
    {
        Normal,
        Elite,
        MiniBoss,
        FinalBoss
    }

    [CreateAssetMenu(
        fileName = "MonsterData_New",
        menuName = "Laplace/Monster System/Monster Data")]
    public sealed class MonsterData : ScriptableObject
    {
        [Header("Identity")]
        public string monsterId = "crimson_ghoul";
        public string monsterName = "Crypt Ghoul Stalker";
        public MonsterTier monsterType = MonsterTier.Normal;
        [Min(1)] public int monsterLevel = 1;
        public GameObject monsterPrefab;
        public Sprite monsterIcon;
        public RuntimeAnimatorController animatorController;

        [Header("Modular Config Assets")]
        public MonsterStatsData statsData;
        public MonsterAttackData attackData;
        public MonsterAIData aiData;
        public MonsterLootData lootTable;
        public BossPhaseData bossPhaseData;

        [Header("Quick Fallback Overrides")]
        [Min(10f)] public float maxHp = 460f;
        [Min(1f)] public float attack = 68f;
        [Min(0f)] public float defense = 42f;
        [Min(0.5f)] public float movementSpeed = 4.1f;
        [Min(2f)] public float detectionRange = 9f;
        [Min(1f)] public float attackRange = 2.35f;
        [Min(0.3f)] public float attackCooldown = 1.85f;
    }
}
