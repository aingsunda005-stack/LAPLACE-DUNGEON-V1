using Laplace.Game.CharacterSystem.Ultimate;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class UltimateUI : MonoBehaviour
    {
        [SerializeField] private Button ultimateButton;
        [SerializeField] private Image energyFillImage;
        [SerializeField] private TMP_Text energyPercentText;
        [SerializeField] private GameObject readyGlowObject;

        private UltimateManager _ultimateManager;

        public void Bind(UltimateManager ultimateManager)
        {
            if (_ultimateManager != null) _ultimateManager.OnUltimateEnergyChanged -= HandleEnergyChanged;
            _ultimateManager = ultimateManager;

            ultimateButton?.onClick.RemoveAllListeners();
            if (_ultimateManager == null) return;

            ultimateButton?.onClick.AddListener(() => _ultimateManager.TryActivateUltimate());
            _ultimateManager.OnUltimateEnergyChanged += HandleEnergyChanged;

            float req = _ultimateManager.UltimateData != null ? _ultimateManager.UltimateData.requiredEnergy : 100f;
            HandleEnergyChanged(_ultimateManager.CurrentEnergy, req);
        }

        private void OnDestroy()
        {
            if (_ultimateManager != null) _ultimateManager.OnUltimateEnergyChanged -= HandleEnergyChanged;
        }

        private void HandleEnergyChanged(float current, float required)
        {
            float ratio = required > 0f ? Mathf.Clamp01(current / required) : 0f;
            bool ready = _ultimateManager != null && _ultimateManager.IsReady;

            if (energyFillImage != null) energyFillImage.fillAmount = ratio;
            if (energyPercentText != null) energyPercentText.text = ready ? "READY" : $"{Mathf.RoundToInt(ratio * 100f)}%";
            if (readyGlowObject != null) readyGlowObject.SetActive(ready);
            if (ultimateButton != null) ultimateButton.interactable = ready;
        }
    }
}
