using Laplace.Game.CharacterSystem.Progression;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterLevelUI : MonoBehaviour
    {
        [SerializeField] private TMP_Text levelLabel;
        [SerializeField] private TMP_Text expFractionLabel;
        [SerializeField] private Slider expSlider;
        [SerializeField] private GameObject levelUpToastBanner;

        private CharacterLevelSystem _levelSystem;
        private CharacterEXPSystem _expSystem;

        public void Bind(CharacterLevelSystem levelSystem, CharacterEXPSystem expSystem)
        {
            Unbind();
            _levelSystem = levelSystem;
            _expSystem = expSystem;

            if (_levelSystem != null) _levelSystem.OnCharacterLevelUp += HandleLevelUp;
            if (_expSystem != null) _expSystem.OnExpChanged += HandleExpChanged;

            RefreshAll();
        }

        private void OnDestroy() => Unbind();

        private void Unbind()
        {
            if (_levelSystem != null) _levelSystem.OnCharacterLevelUp -= HandleLevelUp;
            if (_expSystem != null) _expSystem.OnExpChanged -= HandleExpChanged;
        }

        private void RefreshAll()
        {
            if (_levelSystem != null && levelLabel != null)
            {
                levelLabel.text = $"LV.{_levelSystem.CurrentLevel}";
            }
            if (_expSystem != null)
            {
                HandleExpChanged(_expSystem.CurrentExp, _expSystem.RequiredExp);
            }
        }

        private void HandleLevelUp(int newLevel)
        {
            if (levelLabel != null) levelLabel.text = $"LV.{newLevel}";
            if (levelUpToastBanner != null) levelUpToastBanner.SetActive(true);
        }

        private void HandleExpChanged(int current, int required)
        {
            if (expSlider != null) expSlider.value = required > 0 ? (float)current / required : 1f;
            if (expFractionLabel != null) expFractionLabel.text = $"{current} / {required} EXP";
        }
    }
}
