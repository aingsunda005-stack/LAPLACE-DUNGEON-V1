using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Rooms;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Controls dungeon ambient lighting, directional fill, and mobile-budgeted torch flicker loops.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonLighting : MonoBehaviour
    {
        [Header("Scene Lights")]
        [SerializeField] private Light keyDirectionalLight;
        [SerializeField] private List<Light> activeTorches = new List<Light>();
        [SerializeField] private float torchFlickerAmplitude = 0.24f;
        [SerializeField] private float torchFlickerSpeed = 6.2f;

        private Color _targetAmbient = new Color(0.11f, 0.13f, 0.21f, 1f);
        private float _baseTorchIntensity = 2.4f;

        private void Update()
        {
            RenderSettings.ambientLight = Color.Lerp(RenderSettings.ambientLight, _targetAmbient, Time.deltaTime * 2.5f);

            float t = Time.time * torchFlickerSpeed;
            for (int i = 0; i < activeTorches.Count; i++)
            {
                Light torch = activeTorches[i];
                if (torch == null || !torch.enabled) continue;
                float flicker = Mathf.Sin(t + i * 1.37f) * 0.6f + Mathf.Sin(t * 2.1f + i) * 0.4f;
                torch.intensity = Mathf.Max(0.4f, _baseTorchIntensity + flicker * torchFlickerAmplitude);
            }
        }

        public void ApplyDungeonBaseline(DungeonData data)
        {
            if (data == null) return;
            _targetAmbient = data.ambientLightColor;
            _baseTorchIntensity = data.torchBaseIntensity;
            RenderSettings.ambientLight = data.ambientLightColor;
        }

        public void ApplyAreaPreset(AreaLightingPreset preset)
        {
            switch (preset)
            {
                case AreaLightingPreset.TreasureGold:
                    _targetAmbient = new Color(0.24f, 0.19f, 0.10f, 1f);
                    break;
                case AreaLightingPreset.BossArenaRed:
                    _targetAmbient = new Color(0.24f, 0.08f, 0.09f, 1f);
                    break;
                case AreaLightingPreset.LavaChamberWarm:
                    _targetAmbient = new Color(0.26f, 0.11f, 0.06f, 1f);
                    break;
                case AreaLightingPreset.SecretArcaneViolet:
                    _targetAmbient = new Color(0.16f, 0.10f, 0.24f, 1f);
                    break;
                case AreaLightingPreset.SafeSanctuaryBlue:
                    _targetAmbient = new Color(0.10f, 0.17f, 0.24f, 1f);
                    break;
                case AreaLightingPreset.ExitMoonlight:
                    _targetAmbient = new Color(0.14f, 0.20f, 0.26f, 1f);
                    break;
                default:
                    _targetAmbient = new Color(0.11f, 0.13f, 0.21f, 1f);
                    break;
            }
        }
    }
}
