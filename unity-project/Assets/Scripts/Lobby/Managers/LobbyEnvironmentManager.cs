using System.Collections.Generic;
using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;

namespace Laplace.Game.Lobby.Managers
{
    /// <summary>
    /// Controls the 3D Lobby architectural environment, Android LOD optimization,
    /// GPU instancing for repeated props, and object pooling for ambient particle effects.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyEnvironmentManager : MonoBehaviour
    {
        [Header("3D Environment References")]
        [SerializeField] private GameObject lobbyPlatformRoot;
        [SerializeField] private LODGroup[] environmentLodGroups;
        [SerializeField] private MeshRenderer[] instancedDecorRenderers;

        [Header("Object-Pooled Ambient Particles")]
        [SerializeField] private ParticleSystem ambientDustPrefab;
        [SerializeField, Range(1, 8)] private int maxPooledParticleSystems = 4;
        [SerializeField] private Transform[] particleAnchorPoints;

        private readonly List<ParticleSystem> _particlePool = new List<ParticleSystem>();
        private bool _isInitialized;

        private void OnEnable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged += HandleGraphicsQualityChanged;
            }
        }

        private void OnDisable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged -= HandleGraphicsQualityChanged;
            }
        }

        public void InitializeEnvironment()
        {
            if (_isInitialized)
            {
                return;
            }

            _isInitialized = true;
            ConfigureGpuInstancing();
            BuildParticlePool();

            QualityPreset preset = GraphicsManager.HasInstance
                ? GraphicsManager.Instance.CurrentPreset
                : QualityPreset.Medium;

            ApplyAndroidEnvironmentOptimization(preset);
        }

        private void HandleGraphicsQualityChanged(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            ApplyAndroidEnvironmentOptimization(preset);
        }

        public void ApplyAndroidEnvironmentOptimization(QualityPreset preset)
        {
            float lodBias = preset switch
            {
                QualityPreset.Low => 0.65f,
                QualityPreset.Medium => 1.0f,
                QualityPreset.High => 1.4f,
                _ => 1.0f
            };
            QualitySettings.lodBias = lodBias;

            int activeParticleCount = preset switch
            {
                QualityPreset.Low => 1,
                QualityPreset.Medium => Mathf.Min(2, _particlePool.Count),
                QualityPreset.High => _particlePool.Count,
                _ => Mathf.Min(2, _particlePool.Count)
            };

            for (int i = 0; i < _particlePool.Count; i++)
            {
                ParticleSystem ps = _particlePool[i];
                if (ps == null) continue;

                bool shouldPlay = i < activeParticleCount;
                ps.gameObject.SetActive(shouldPlay);
                if (shouldPlay && !ps.isPlaying)
                {
                    ps.Play();
                }
            }
        }

        private void ConfigureGpuInstancing()
        {
            if (instancedDecorRenderers == null)
            {
                return;
            }

            for (int i = 0; i < instancedDecorRenderers.Length; i++)
            {
                MeshRenderer mr = instancedDecorRenderers[i];
                if (mr != null && mr.sharedMaterial != null)
                {
                    mr.sharedMaterial.enableInstancing = true;
                }
            }
        }

        private void BuildParticlePool()
        {
            if (ambientDustPrefab == null || particleAnchorPoints == null)
            {
                return;
            }

            int count = Mathf.Min(maxPooledParticleSystems, particleAnchorPoints.Length);
            for (int i = 0; i < count; i++)
            {
                if (particleAnchorPoints[i] == null) continue;
                ParticleSystem pooled = Instantiate(
                    ambientDustPrefab,
                    particleAnchorPoints[i].position,
                    Quaternion.identity,
                    particleAnchorPoints[i]
                );
                pooled.gameObject.SetActive(false);
                _particlePool.Add(pooled);
            }
        }
    }
}
