using Laplace.Game.CharacterSystem.Stats;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterStatsUI : MonoBehaviour
    {
        [Header("Resource Bars")]
        [SerializeField] private Slider hpSlider;
        [SerializeField] private TMP_Text hpText;
        [SerializeField] private Slider manaSlider;
        [SerializeField] private TMP_Text manaText;
        [SerializeField] private Slider staminaSlider;
        [SerializeField] private TMP_Text staminaText;

        [Header("Attribute Readouts")]
        [SerializeField] private TMP_Text physicalAttackText;
        [SerializeField] private TMP_Text magicAttackText;
        [SerializeField] private TMP_Text defenseText;
        [SerializeField] private TMP_Text criticalText;
        [SerializeField] private TMP_Text speedText;

        private CharacterStats _stats;
        private HealthSystem _health;
        private ManaSystem _mana;
        private StaminaSystem _stamina;

        public void Bind(CharacterStats stats, HealthSystem health, ManaSystem mana, StaminaSystem stamina)
        {
            Unbind();
            _stats = stats;
            _health = health;
            _mana = mana;
            _stamina = stamina;

            if (_stats != null) _stats.OnStatsRecalculated += RefreshAttributes;
            if (_health != null) _health.OnHealthChanged += UpdateHealthBar;
            if (_mana != null) _mana.OnManaChanged += UpdateManaBar;
            if (_stamina != null) _stamina.OnStaminaChanged += UpdateStaminaBar;

            RefreshAttributes();
            if (_health != null) UpdateHealthBar(_health.CurrentHP, _health.MaxHP);
            if (_mana != null) UpdateManaBar(_mana.CurrentMana, _mana.MaxMana);
            if (_stamina != null) UpdateStaminaBar(_stamina.CurrentStamina, _stamina.MaxStamina);
        }

        private void OnDestroy() => Unbind();

        private void Unbind()
        {
            if (_stats != null) _stats.OnStatsRecalculated -= RefreshAttributes;
            if (_health != null) _health.OnHealthChanged -= UpdateHealthBar;
            if (_mana != null) _mana.OnManaChanged -= UpdateManaBar;
            if (_stamina != null) _stamina.OnStaminaChanged -= UpdateStaminaBar;
        }

        private void RefreshAttributes()
        {
            if (_stats == null) return;
            if (physicalAttackText != null) physicalAttackText.text = $"{_stats.PhysicalAttack:0}";
            if (magicAttackText != null) magicAttackText.text = $"{_stats.MagicAttack:0}";
            if (defenseText != null) defenseText.text = $"{_stats.Defense:0}";
            if (criticalText != null) criticalText.text = $"{_stats.CriticalRate:0.0}% / {_stats.CriticalDamage:0}%";
            if (speedText != null) speedText.text = $"{_stats.MovementSpeed:0.1} m/s · {_stats.AttackSpeed:0.00}x";
        }

        private void UpdateHealthBar(float current, float max)
        {
            if (hpSlider != null) hpSlider.value = max > 0f ? current / max : 0f;
            if (hpText != null) hpText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }

        private void UpdateManaBar(float current, float max)
        {
            if (manaSlider != null) manaSlider.value = max > 0f ? current / max : 0f;
            if (manaText != null) manaText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }

        private void UpdateStaminaBar(float current, float max)
        {
            if (staminaSlider != null) staminaSlider.value = max > 0f ? current / max : 0f;
            if (staminaText != null) staminaText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }
    }
}
