using System;
using System.Collections.Generic;
using Laplace.Game.Settings;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Laplace.Game.Managers
{
    /// <summary>
    /// Manages Android URP graphics presets (Low, Medium, High),
    /// applies URP Render Scale, Shadow Distance, MSAA, Texture Quality, and Effects,
    /// and persists user selection in PlayerPrefs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class GraphicsManager : PersistentSingleton<GraphicsManager>
    {
        private const string PlayerPrefsQualityKey = "Laplace_Android_GraphicsQuality";

        [Header("Optional ScriptableObject Profiles")]
        [SerializeField]
        private QualityProfileData lowProfile;

        [SerializeField]
        private QualityProfileData mediumProfile;

        [SerializeField]
        private QualityProfileData highProfile;

        public event Action<QualityPreset, QualityRuntimeSnapshot> OnQualityChanged;

        public QualityPreset CurrentPreset { get; private set; } = QualityPreset.Medium;
        public QualityRuntimeSnapshot CurrentSnapshot { get; private set; }

        private bool _isInitialized;

        public readonly struct QualityRuntimeSnapshot
        {
            public readonly QualityPreset Preset;
            public readonly float RenderScale;
            public readonly float ShadowDistance;
            public readonly int MsaaSamples;
            public readonly int TextureMipmapLimit;
            public readonly bool EffectsEnabled;

            public QualityRuntimeSnapshot(
                QualityPreset preset,
                float renderScale,
                float shadowDistance,
                int msaaSamples,
                int textureMipmapLimit,
                bool effectsEnabled)
            {
                Preset = preset;
                RenderScale = renderScale;
                ShadowDistance = shadowDistance;
                MsaaSamples = msaaSamples;
                TextureMipmapLimit = textureMipmapLimit;
                EffectsEnabled = effectsEnabled;
            }
        }

        private static readonly Dictionary<QualityPreset, QualityRuntimeSnapshot> DefaultSnapshots =
            new Dictionary<QualityPreset, QualityRuntimeSnapshot>
            {
                {
                    QualityPreset.Low,
                    new QualityRuntimeSnapshot(QualityPreset.Low, 0.70f, 20f, 1, 2, false)
                },
                {
                    QualityPreset.Medium,
                    new QualityRuntimeSnapshot(QualityPreset.Medium, 0.85f, 45f, 2, 1, false)
                },
                {
                    QualityPreset.High,
                    new QualityRuntimeSnapshot(QualityPreset.High, 1.00f, 80f, 4, 0, true)
                }
            };

        protected override void OnSingletonInitialized()
        {
            Initialize();
        }

        public void Initialize()
        {
            if (_isInitialized)
            {
                return;
            }

            _isInitialized = true;
            QualityPreset savedPreset = LoadSavedPreset();
            ApplyPreset(savedPreset, saveToPrefs: false);
        }

        public void SetQualityPreset(QualityPreset preset)
        {
            ApplyPreset(preset, saveToPrefs: true);
        }

        public void SetQualityPresetByIndex(int index)
        {
            if (!Enum.IsDefined(typeof(QualityPreset), index))
            {
                Debug.LogWarning($"[GraphicsManager] Invalid quality preset index: {index}");
                return;
            }

            ApplyPreset((QualityPreset)index, saveToPrefs: true);
        }

        private QualityPreset LoadSavedPreset()
        {
            int defaultIndex = (int)QualityPreset.Medium;
            int stored = PlayerPrefs.GetInt(PlayerPrefsQualityKey, defaultIndex);
            return Enum.IsDefined(typeof(QualityPreset), stored)
                ? (QualityPreset)stored
                : QualityPreset.Medium;
        }

        private void ApplyPreset(QualityPreset preset, bool saveToPrefs)
        {
            CurrentPreset = preset;
            QualityRuntimeSnapshot snapshot = ResolveSnapshot(preset);
            CurrentSnapshot = snapshot;

            int qualityLevelCount = QualitySettings.names.Length;
            int targetLevelIndex = Mathf.Clamp((int)preset, 0, Mathf.Max(0, qualityLevelCount - 1));
            QualitySettings.SetQualityLevel(targetLevelIndex, applyExpensiveChanges: true);

            ApplyTextureQuality(snapshot.TextureMipmapLimit);
            ApplyShadowSettings(preset, snapshot.ShadowDistance);
            ApplyUrpPipelineSettings(snapshot);

            if (saveToPrefs)
            {
                PlayerPrefs.SetInt(PlayerPrefsQualityKey, (int)preset);
                PlayerPrefs.Save();
            }

            OnQualityChanged?.Invoke(preset, snapshot);
        }

        private QualityRuntimeSnapshot ResolveSnapshot(QualityPreset preset)
        {
            QualityProfileData profile = preset switch
            {
                QualityPreset.Low => lowProfile,
                QualityPreset.Medium => mediumProfile,
                QualityPreset.High => highProfile,
                _ => mediumProfile
            };

            if (profile != null)
            {
                return new QualityRuntimeSnapshot(
                    profile.preset,
                    profile.renderScale,
                    profile.shadowDistance,
                    profile.msaaSampleCount,
                    profile.textureMipmapLimit,
                    profile.enablePostProcessingEffects
                );
            }

            return DefaultSnapshots[preset];
        }

        private static void ApplyTextureQuality(int mipmapLimit)
        {
#if UNITY_2022_2_OR_NEWER
            QualitySettings.globalTextureMipmapLimit = mipmapLimit;
#else
            QualitySettings.masterTextureLimit = mipmapLimit;
#endif
        }

        private static void ApplyShadowSettings(QualityPreset preset, float shadowDistance)
        {
            QualitySettings.shadowDistance = shadowDistance;
            QualitySettings.shadows = preset == QualityPreset.Low
                ? ShadowQuality.HardOnly
                : ShadowQuality.All;
        }

        private static void ApplyUrpPipelineSettings(QualityRuntimeSnapshot snapshot)
        {
            UniversalRenderPipelineAsset urpAsset =
                (QualitySettings.renderPipeline as UniversalRenderPipelineAsset)
                ?? (GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset);

            if (urpAsset == null)
            {
                return;
            }

            urpAsset.renderScale = snapshot.RenderScale;
            urpAsset.shadowDistance = snapshot.ShadowDistance;
            urpAsset.msaaSampleCount = snapshot.MsaaSamples;
        }
    }
}
