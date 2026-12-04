using UnityEngine;

namespace Laplace.Game.Settings
{
    /// <summary>
    /// Data container for an Android URP graphics quality tier.
    /// </summary>
    [CreateAssetMenu(fileName = "QualityProfile", menuName = "Laplace/Settings/Quality Profile Data")]
    public sealed class QualityProfileData : ScriptableObject
    {
        [Header("Preset Identity")]
        public QualityPreset preset = QualityPreset.Medium;
        public int unityQualityLevelIndex = 1;

        [Header("URP Render Parameters")]
        [Range(0.5f, 1.0f)]
        public float renderScale = 0.85f;

        [Range(10f, 120f)]
        public float shadowDistance = 45f;

        [Tooltip("1 = OFF, 2 = 2x MSAA, 4 = 4x MSAA")]
        public int msaaSampleCount = 2;

        [Header("Textures & Effects")]
        [Tooltip("0 = Full Res (High), 1 = Half Res (Medium), 2 = Quarter Res (Low)")]
        [Range(0, 2)]
        public int textureMipmapLimit = 1;

        public ShadowQuality shadowQuality = ShadowQuality.HardOnly;
        public bool enablePostProcessingEffects = false;
    }
}
