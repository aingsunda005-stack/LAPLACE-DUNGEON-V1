using UnityEngine;

namespace Laplace.Game.CharacterSystem.Data
{
    [CreateAssetMenu(fileName = "CharacterUltimateData", menuName = "Laplace/Character System/Ultimate Data", order = 4)]
    public sealed class CharacterUltimateData : ScriptableObject
    {
        [Header("Identity")]
        public string ultimateId = "warrior_berserker_awakening";
        public string ultimateName = "Berserker Awakening";
        [TextArea(2, 4)]
        public string description = "Unleashes primal battle fury, erupting in a radial shockwave and boosting power.";
        public Sprite ultimateIcon;

        [Header("Activation Requirements")]
        [Range(10f, 100f)] public float requiredEnergy = 100f;
        [Min(5f)] public float cooldownSeconds = 28f;

        [Header("Damage & Visual Effects")]
        public string animationTrigger = "Ultimate";
        public GameObject ultimateVfxPrefab;
        public bool usesMagicScaling;
        [Min(0f)] public float baseDamageValue = 520f;
        [Range(0.5f, 6f)] public float damageScalingMultiplier = 2.6f;
        [Min(1f)] public float effectRadius = 6f;
        [Min(0f)] public float auraDurationSeconds = 8f;
    }
}
