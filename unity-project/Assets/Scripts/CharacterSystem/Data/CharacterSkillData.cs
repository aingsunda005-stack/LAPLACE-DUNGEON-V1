using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    public enum SkillResourceType
    {
        Mana = 0,
        Stamina = 1,
        Hybrid = 2,
    }

    [CreateAssetMenu(fileName = "CharacterSkillData", menuName = "Laplace/Character System/Skill Data", order = 3)]
    public sealed class CharacterSkillData : ScriptableObject
    {
        [Header("Identity")]
        public string skillId = "warrior_heavy_slash";
        public string skillName = "Heavy Slash";
        [TextArea(2, 4)]
        public string skillDescription = "Delivers a crushing overhead cleave dealing high physical damage.";
        public Sprite skillIcon;

        [Header("Animation & Pooled VFX")]
        public string animationTrigger = "Skill1";
        public GameObject vfxPrefab;
        public bool usesMagicScaling;

        [Header("Costs & Timings")]
        public SkillResourceType resourceType = SkillResourceType.Mana;
        [Min(0f)] public float cooldownSeconds = 6f;
        [Min(0f)] public float manaCost = 25f;
        [Min(0f)] public float staminaCost = 10f;

        [Header("Damage, Range & Progression")]
        [Min(0f)] public float baseDamageValue = 210f;
        [Range(0.1f, 5f)] public float attackScalingMultiplier = 1.45f;
        [Min(0.5f)] public float skillRange = 3.2f;
        [Min(1)] public int skillLevel = 1;
        [Min(1)] public int unlockRequiredCharacterLevel = 1;
    }
}
