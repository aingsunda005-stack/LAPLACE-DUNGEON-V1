using Laplace.Game.Lobby.Camera;
using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    /// <summary>
    /// Controls Graphics, Audio, Controls, Language, and Display preferences.
    /// Integrates directly with Stage 1 GraphicsManager and CharacterCamera sensitivity.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ExtendedSettingsUI : MonoBehaviour
    {
        private const string MasterVolKey = "Laplace_Audio_Master";
        private const string MusicVolKey = "Laplace_Audio_Music";
        private const string SfxVolKey = "Laplace_Audio_Sfx";
        private const string CamSensKey = "Laplace_Controls_CamSensitivity";
        private const string LangKey = "Laplace_System_Language";
        private const string ResScaleKey = "Laplace_Display_ResScale";

        [Header("Scene References")]
        [SerializeField] private CharacterCamera characterCamera;

        [Header("UI Controls")]
        [SerializeField] private Slider masterVolumeSlider;
        [SerializeField] private Slider musicVolumeSlider;
        [SerializeField] private Slider sfxVolumeSlider;
        [SerializeField] private Slider cameraSensitivitySlider;
        [SerializeField] private Dropdown graphicsDropdown;
        [SerializeField] private Dropdown languageDropdown;
        [SerializeField] private Dropdown resolutionDropdown;
        [SerializeField] private Button saveButton;
        [SerializeField] private Button restoreDefaultButton;

        private void Awake()
        {
            if (saveButton != null) saveButton.onClick.AddListener(SaveSettings);
            if (restoreDefaultButton != null) restoreDefaultButton.onClick.AddListener(RestoreDefaultSettings);
        }

        private void OnEnable()
        {
            LoadIntoUI();
        }

        public void LoadIntoUI()
        {
            if (masterVolumeSlider != null) masterVolumeSlider.value = PlayerPrefs.GetFloat(MasterVolKey, 0.85f);
            if (musicVolumeSlider != null) musicVolumeSlider.value = PlayerPrefs.GetFloat(MusicVolKey, 0.70f);
            if (sfxVolumeSlider != null) sfxVolumeSlider.value = PlayerPrefs.GetFloat(SfxVolKey, 0.90f);
            if (cameraSensitivitySlider != null) cameraSensitivitySlider.value = PlayerPrefs.GetFloat(CamSensKey, 1.0f);
            if (graphicsDropdown != null && GraphicsManager.HasInstance)
            {
                graphicsDropdown.value = (int)GraphicsManager.Instance.CurrentPreset;
            }
            if (languageDropdown != null) languageDropdown.value = PlayerPrefs.GetInt(LangKey, 0);
            if (resolutionDropdown != null) resolutionDropdown.value = PlayerPrefs.GetInt(ResScaleKey, 1);
        }

        public void SaveSettings()
        {
            if (graphicsDropdown != null && GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.SetQualityPresetByIndex(graphicsDropdown.value);
            }

            if (masterVolumeSlider != null)
            {
                AudioListener.volume = masterVolumeSlider.value;
                PlayerPrefs.SetFloat(MasterVolKey, masterVolumeSlider.value);
            }

            if (musicVolumeSlider != null) PlayerPrefs.SetFloat(MusicVolKey, musicVolumeSlider.value);
            if (sfxVolumeSlider != null) PlayerPrefs.SetFloat(SfxVolKey, sfxVolumeSlider.value);

            if (cameraSensitivitySlider != null)
            {
                PlayerPrefs.SetFloat(CamSensKey, cameraSensitivitySlider.value);
                if (characterCamera != null) characterCamera.SetSensitivity(cameraSensitivitySlider.value);
            }

            if (languageDropdown != null) PlayerPrefs.SetInt(LangKey, languageDropdown.value);
            if (resolutionDropdown != null) PlayerPrefs.SetInt(ResScaleKey, resolutionDropdown.value);

            PlayerPrefs.Save();
        }

        public void RestoreDefaultSettings()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.SetQualityPreset(QualityPreset.Medium);
            }

            PlayerPrefs.SetFloat(MasterVolKey, 0.85f);
            PlayerPrefs.SetFloat(MusicVolKey, 0.70f);
            PlayerPrefs.SetFloat(SfxVolKey, 0.90f);
            PlayerPrefs.SetFloat(CamSensKey, 1.0f);
            PlayerPrefs.SetInt(LangKey, 0);
            PlayerPrefs.SetInt(ResScaleKey, 1);
            PlayerPrefs.Save();

            LoadIntoUI();
            if (characterCamera != null) characterCamera.SetSensitivity(1.0f);
        }
    }
}
