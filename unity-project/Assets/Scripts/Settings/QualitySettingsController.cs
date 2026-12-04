using Laplace.Game.Managers;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Settings
{
    /// <summary>
    /// UI Controller in MainMenuScene for switching Android URP quality presets
    /// and reflecting current Render Scale, Shadow Distance, MSAA, and Texture settings.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class QualitySettingsController : MonoBehaviour
    {
        [Header("Preset Buttons")]
        [SerializeField]
        private Button lowButton;

        [SerializeField]
        private Button mediumButton;

        [SerializeField]
        private Button highButton;

        [Header("Readout Labels")]
        [SerializeField]
        private Text activePresetText;

        [SerializeField]
        private Text presetDetailsText;

        [Header("Highlight Colors")]
        [SerializeField]
        private Color selectedButtonColor = new Color(0.11f, 0.31f, 0.85f, 1f);

        [SerializeField]
        private Color unselectedButtonColor = new Color(0.16f, 0.21f, 0.30f, 1f);

        private void Awake()
        {
            if (lowButton != null) lowButton.onClick.AddListener(SetLowQuality);
            if (mediumButton != null) mediumButton.onClick.AddListener(SetMediumQuality);
            if (highButton != null) highButton.onClick.AddListener(SetHighQuality);
        }

        private void OnEnable()
        {
            if (!GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.Initialize();
            }

            GraphicsManager.Instance.OnQualityChanged += HandleQualityChanged;
            RefreshUI(GraphicsManager.Instance.CurrentPreset, GraphicsManager.Instance.CurrentSnapshot);
        }

        private void OnDisable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged -= HandleQualityChanged;
            }
        }

        private void OnDestroy()
        {
            if (lowButton != null) lowButton.onClick.RemoveListener(SetLowQuality);
            if (mediumButton != null) mediumButton.onClick.RemoveListener(SetMediumQuality);
            if (highButton != null) highButton.onClick.RemoveListener(SetHighQuality);
        }

        public void SetLowQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.Low);
        public void SetMediumQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.Medium);
        public void SetHighQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.High);

        public void SetQuality(int index)
        {
            GraphicsManager.Instance.SetQualityPresetByIndex(index);
        }

        private void HandleQualityChanged(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            RefreshUI(preset, snapshot);
        }

        private void RefreshUI(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            UpdateButtonVisual(lowButton, preset == QualityPreset.Low);
            UpdateButtonVisual(mediumButton, preset == QualityPreset.Medium);
            UpdateButtonVisual(highButton, preset == QualityPreset.High);

            if (activePresetText != null)
            {
                activePresetText.text = $"Grafis Aktif: {preset.ToString().ToUpperInvariant()}";
            }

            if (presetDetailsText != null)
            {
                string aaText = snapshot.MsaaSamples <= 1 ? "OFF" : $"{snapshot.MsaaSamples}x MSAA";
                string texText = snapshot.TextureMipmapLimit switch
                {
                    2 => "Rendah",
                    1 => "Sedang",
                    _ => "Tinggi"
                };
                string fxText = preset switch
                {
                    QualityPreset.Low => "Minimal",
                    QualityPreset.Medium => "Sedang",
                    _ => "Tinggi"
                };

                presetDetailsText.text =
                    $"Render Scale: {snapshot.RenderScale:0.00}  |  Shadow: {snapshot.ShadowDistance:0}m  |  AA: {aaText}  |  Texture: {texText}  |  Effects: {fxText}";
            }
        }

        private void UpdateButtonVisual(Button button, bool isSelected)
        {
            if (button == null || button.targetGraphic == null)
            {
                return;
            }

            button.targetGraphic.color = isSelected ? selectedButtonColor : unselectedButtonColor;
        }
    }
}
