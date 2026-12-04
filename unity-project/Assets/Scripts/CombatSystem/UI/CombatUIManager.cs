using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Attacks;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Ultimate;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class CombatUIManager : MonoBehaviour
    {
        [Header("Player Systems")]
        [SerializeField] private HealthSystem healthSystem;
        [SerializeField] private ManaSystem manaSystem;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private ComboAttack comboAttack;
        [SerializeField] private UltimateAttackController ultimateController;
        [SerializeField] private CombatStateManager stateManager;

        [Header("HUD Bars")]
        [SerializeField] private Image hpFill;
        [SerializeField] private Image manaFill;
        [SerializeField] private Image staminaFill;
        [SerializeField] private Image ultimateFill;

        [Header("Combo & State Labels")]
        [SerializeField] private TextMeshProUGUI comboText;
        [SerializeField] private TextMeshProUGUI stateText;

        private void OnEnable()
        {
            if (comboAttack != null)
            {
                comboAttack.OnComboStepStarted += HandleComboStarted;
                comboAttack.OnComboReset += HandleComboReset;
            }
            if (stateManager != null)
            {
                stateManager.OnStateChanged += HandleStateChanged;
            }
        }

        private void OnDisable()
        {
            if (comboAttack != null)
            {
                comboAttack.OnComboStepStarted -= HandleComboStarted;
                comboAttack.OnComboReset -= HandleComboReset;
            }
            if (stateManager != null)
            {
                stateManager.OnStateChanged -= HandleStateChanged;
            }
        }

        private void Update()
        {
            if (hpFill != null && healthSystem != null)
                hpFill.fillAmount = Mathf.Clamp01(healthSystem.CurrentHealth / Mathf.Max(1f, healthSystem.MaxHealth));
            if (manaFill != null && manaSystem != null)
                manaFill.fillAmount = Mathf.Clamp01(manaSystem.CurrentMana / Mathf.Max(1f, manaSystem.MaxMana));
            if (staminaFill != null && staminaSystem != null)
                staminaFill.fillAmount = Mathf.Clamp01(staminaSystem.CurrentStamina / Mathf.Max(1f, staminaSystem.MaxStamina));
            if (ultimateFill != null && ultimateController != null)
                ultimateFill.fillAmount = Mathf.Clamp01(ultimateController.CurrentEnergy / Mathf.Max(1f, ultimateController.RequiredEnergy));
        }

        private void HandleComboStarted(int count, string stepName)
        {
            if (comboText != null) comboText.text = $"{count} HIT · {stepName}";
        }

        private void HandleComboReset()
        {
            if (comboText != null) comboText.text = string.Empty;
        }

        private void HandleStateChanged(CombatState _, CombatState next)
        {
            if (stateText != null) stateText.text = next.ToString();
        }
    }
}
