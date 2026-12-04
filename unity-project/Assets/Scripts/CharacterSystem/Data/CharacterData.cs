using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    public enum CharacterClass
    {
        Warrior = 0,
        Mage = 1,
        Archer = 2,
        Rogue = 3,
    }

    /// <summary>
    /// Modular configuration asset for a playable RPG Character Class.
    /// Add new characters cleanly by creating an instance of this ScriptableObject.
    /// </summary>
    [CreateAssetMenu(fileName = "CharacterData", menuName = "Laplace/Character System/Character Data", order = 1)]
    public sealed class CharacterData : ScriptableObject
    {
        [Header("Identity")]
        public string characterId = "warrior";
        public string characterName = "Warrior";
        public CharacterClass characterClass = CharacterClass.Warrior;
        [TextArea(2, 5)]
        public string characterDescription = "Frontline melee fighter with high HP, heavy physical damage, and armor defense.";

        [Header("Visuals & Prefab")]
        public GameObject characterPrefab;
        public Sprite characterIcon;
        public Color themeAccentColor = new Color(0.94f, 0.27f, 0.27f, 1f);

        [Header("Modular Config Assets")]
        public CharacterStatsData characterStats;
        public CharacterSkillData[] characterSkills = new CharacterSkillData[3];
        public CharacterUltimateData ultimateSkill;
        public CharacterAnimationData animationData;
        public RuntimeAnimatorController animatorController;

        public RuntimeAnimatorController ResolveAnimatorController()
        {
            if (animatorController != null) return animatorController;
            return animationData != null ? animationData.animatorController : null;
        }
    }
}
