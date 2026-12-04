using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.MonsterSystem.UI
{
    public sealed class MonsterHealthUI : MonoBehaviour
    {
        [SerializeField] private Canvas rootCanvas;
        [SerializeField] private Slider hpSlider;
        [SerializeField] private TMP_Text nameText;
        [SerializeField] private GameObject eliteIndicator;

        private Camera _mainCam;

        public void Bind(MonsterController monster)
        {
            _mainCam = Camera.main;
            if (monster == null || monster.Data == null) return;

            if (nameText != null) nameText.text = $"{monster.Data.monsterName} Lv.{monster.Data.monsterLevel}";
            if (eliteIndicator != null) eliteIndicator.SetActive(monster.Data.monsterType == MonsterTier.Elite);

            bool isBoss = monster.Data.monsterType == MonsterTier.MiniBoss || monster.Data.monsterType == MonsterTier.FinalBoss;
            if (rootCanvas != null) rootCanvas.gameObject.SetActive(!isBoss);

            if (monster.Health != null)
            {
                monster.Health.OnHealthChanged += HandleHpChanged;
                HandleHpChanged(monster.Health.CurrentHp, monster.Health.MaxHp);
            }
        }

        private void LateUpdate()
        {
            if (_mainCam != null && rootCanvas != null && rootCanvas.gameObject.activeSelf)
            {
                transform.forward = _mainCam.transform.forward;
            }
        }

        private void HandleHpChanged(float current, float max)
        {
            if (hpSlider != null) hpSlider.value = max > 0f ? current / max : 0f;
            if (rootCanvas != null && current <= 0f) rootCanvas.gameObject.SetActive(false);
        }
    }
}
