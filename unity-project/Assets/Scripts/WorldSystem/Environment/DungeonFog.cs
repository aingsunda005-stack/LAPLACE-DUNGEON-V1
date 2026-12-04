using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Smoothly interpolates RenderSettings exponential fog between normal corridors, lava/treasure chambers, and dark zones.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonFog : MonoBehaviour
    {
        [SerializeField] private bool enableFog = true;
        [SerializeField] private float blendSpeed = 2.0f;

        private Color _baseFogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        private float _baseFogDensity = 0.028f;
        private Color _targetFogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        private float _targetFogDensity = 0.028f;

        private void Awake()
        {
            RenderSettings.fog = enableFog;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
        }

        private void Update()
        {
            if (!enableFog) return;
            float k = Time.deltaTime * blendSpeed;
            RenderSettings.fogColor = Color.Lerp(RenderSettings.fogColor, _targetFogColor, k);
            RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, _targetFogDensity, k);
        }

        public void ApplyDungeonBaseline(DungeonData data)
        {
            if (data == null) return;
            _baseFogColor = data.fogColor;
            _baseFogDensity = data.fogDensity;
            _targetFogColor = data.fogColor;
            _targetFogDensity = data.fogDensity;
            RenderSettings.fog = enableFog;
            RenderSettings.fogColor = data.fogColor;
            RenderSettings.fogDensity = data.fogDensity;
        }

        public void SetAreaFog(Color areaColor, float areaDensity, bool useOverride)
        {
            _targetFogColor = useOverride ? areaColor : _baseFogColor;
            _targetFogDensity = useOverride ? areaDensity : _baseFogDensity;
        }
    }
}
