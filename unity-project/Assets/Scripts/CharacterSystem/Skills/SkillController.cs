using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillController : MonoBehaviour
    {
        public CharacterSkillData LastCastedSkill { get; private set; }

        public void PrepareCast(CharacterSkillData skill)
        {
            LastCastedSkill = skill;
        }

        public static float ComputeScaledSkillDamage(CharacterSkillData skill, CharacterStats stats)
        {
            if (skill == null || stats == null) return 0f;
            float attr = skill.usesMagicScaling ? stats.MagicAttack : stats.PhysicalAttack;
            float levelBonus = 1f + (Mathf.Max(1, skill.skillLevel) - 1) * 0.12f;
            return (skill.baseDamageValue + attr * skill.attackScalingMultiplier) * levelBonus;
        }
    }
}
