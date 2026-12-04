using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class MonsterStats : MonoBehaviour
    {
        public int Level { get; private set; } = 1;
        public float MaxHp { get; private set; } = 460f;
        public float AttackPower { get; private set; } = 68f;
        public float Defense { get; private set; } = 42f;
        public float OutOfCombatRegen { get; private set; } = 6f;

        public void Initialize(MonsterData data)
        {
            if (data == null) return;
            Level = Mathf.Max(1, data.monsterLevel);

            if (data.statsData != null)
            {
                MaxHp = data.statsData.maxHp + (Level - 1) * data.statsData.hpPerLevel;
                AttackPower = data.statsData.attackPower;
                Defense = data.statsData.defense;
                OutOfCombatRegen = data.statsData.outOfCombatRegenPerSec;
            }
            else
            {
                MaxHp = data.maxHp;
                AttackPower = data.attack;
                Defense = data.defense;
                OutOfCombatRegen = 5f;
            }
        }
    }
}
