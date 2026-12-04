using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;

namespace Laplace.Game.Lobby.Environment
{
    /// <summary>
    /// Controls dynamic lobby lights, atmospheric ambient gradient, and Android shadow budgets.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyLightingController : MonoBehaviour
    {
        [Header("Three-Point Rig")]
        [SerializeField] private Light keyDirectionalLight;
        [SerializeField] private Light rimAccentLight;
        [SerializeField] private float baseKeyIntensity = 1.25f;
        [SerializeField] private float rimPulseAmplitude = 0.22f;
        [SerializeField] private float rimPulseSpeed = 1.1f;

        [Header("Ambient Colors")]
        [SerializeField] private Color skyAmbientColor = new Color(0.16f, 0.24f, 0.38f, 1f);
        [SerializeField] private Color equatorAmbientColor = new Color(0.07f, 0.11f, 0.18f, 1f);
        [SerializeField] private Color groundAmbientColor = new Color(0.03f, 0.04f, 0.07f, 1f);

        private float _baseRimIntensity = 1.6f;

        private void Awake()
        {
            if (rimAccentLight != null)
            {
                _baseRimIntensity = rimAccentLight.intensity;
            }
        }

        private void Update()
        {
            if (rimAccentLight != null && rimAccentLight.enabled)
            {
                rimAccentLight.intensity = _baseRimIntensity + Mathf.Sin(Time.time * rimPulseSpeed) * rimPulseAmplitude;
            }
        }

        public void ApplyQualityOptimizedLighting()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = skyAmbientColor;
            RenderSettings.ambientEquatorColor = equatorAmbientColor;
            RenderSettings.ambientGroundColor = groundAmbientColor;

            QualityPreset preset = GraphicsManager.HasInstance
                ? GraphicsManager.Instance.CurrentPreset
                : QualityPreset.Medium;

            if (keyDirectionalLight != null)
            {
                keyDirectionalLight.intensity = baseKeyIntensity;
                keyDirectionalLight.shadows = preset == QualityPreset.Low
                    ? LightShadows.Hard
                    : LightShadows.Soft;
            }

            if (rimAccentLight != null)
            {
                rimAccentLight.enabled = preset != QualityPreset.Low;
            }
        }
    }
}
