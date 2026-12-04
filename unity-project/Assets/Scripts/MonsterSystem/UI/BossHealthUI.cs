using Laplace.Game.MonsterSystem.Core;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.MonsterSystem.UI
{
    public sealed class BossHealthUI : MonoBehaviour
    {
        [SerializeField] private GameObject panelRoot;
        [SerializeField] private Slider hpSlider;
        [SerializeField] private TMP_Text bossTitleText;
        [SerializeField] private TMP_Text phaseBadgeText;

        public void ShowBossBar(MonsterController boss)
        {
            if (panelRoot != null) panelRoot.SetActive(true);
            if (boss != null && boss.Data != null && bossTitleText != null)
            {
                bossTitleText.text = $"{boss.Data.monsterName} · Lv.{boss.Data.monsterLevel}";
            }
            UpdateBossHp(1f, 1f, 1, false);
        }

        public void UpdateBossHp(float current, float max, int phase, bool isEnraged)
        {
            if (hpSlider != null) hpSlider.value = max > 0f ? current / max : 0f;
            if (phaseBadgeText != null)
            {
                phaseBadgeText.text = isEnraged ? $"PHASE {phase} · ENRAGED" : $"PHASE {phase}";
            }
        }

        public void HideBossBar()
        {
            if (panelRoot != null) panelRoot.SetActive(false);
        }
    }
}
