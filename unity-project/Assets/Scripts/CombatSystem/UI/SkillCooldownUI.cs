using Laplace.Game.CombatSystem.Cooldown;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class SkillCooldownUI : MonoBehaviour
    {
        [SerializeField] private string cooldownKey = "Skill1";
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private Image radialOverlay;
        [SerializeField] private TextMeshProUGUI countdownText;
        [SerializeField] private Button actionButton;

        private void Awake()
        {
            if (cooldownManager != null)
            {
                cooldownManager.OnCooldownUpdated += HandleCooldownUpdated;
            }
        }

        private void OnDestroy()
        {
            if (cooldownManager != null)
            {
                cooldownManager.OnCooldownUpdated -= HandleCooldownUpdated;
            }
        }

        private void HandleCooldownUpdated(string key, float remaining, float duration)
        {
            if (key != cooldownKey) return;

            bool active = remaining > 0.01f;
            if (radialOverlay != null)
            {
                radialOverlay.fillAmount = active && duration > 0f ? remaining / duration : 0f;
            }

            if (countdownText != null)
            {
                countdownText.gameObject.SetActive(active);
                if (active) countdownText.text = remaining.ToString("0.0");
            }

            if (actionButton != null)
            {
                actionButton.interactable = !active;
            }
        }
    }
}
