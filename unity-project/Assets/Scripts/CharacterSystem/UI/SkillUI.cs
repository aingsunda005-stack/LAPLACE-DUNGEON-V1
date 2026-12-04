using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Skills;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class SkillUI : MonoBehaviour
    {
        [System.Serializable]
        public struct SkillSlotWidgets
        {
            public Button triggerButton;
            public Image iconImage;
            public Image cooldownFillImage;
            public TMP_Text cooldownText;
            public TMP_Text manaCostText;
            public GameObject lockedOverlay;
        }

        [SerializeField] private SkillSlotWidgets[] slots = new SkillSlotWidgets[3];

        private SkillManager _skillManager;

        public void Bind(SkillManager skillManager)
        {
            if (_skillManager != null) _skillManager.OnSkillCooldownUpdated -= HandleCooldownUpdated;
            _skillManager = skillManager;

            if (_skillManager == null) return;
            _skillManager.OnSkillCooldownUpdated += HandleCooldownUpdated;

            for (int i = 0; i < slots.Length; i++)
            {
                int slotIndex = i;
                slots[i].triggerButton?.onClick.RemoveAllListeners();
                slots[i].triggerButton?.onClick.AddListener(() => _skillManager.TryUseSkill(slotIndex));
                RefreshSlotMetadata(slotIndex);
            }
        }

        private void OnDestroy()
        {
            if (_skillManager != null) _skillManager.OnSkillCooldownUpdated -= HandleCooldownUpdated;
        }

        private void RefreshSlotMetadata(int index)
        {
            CharacterSkillData skill = _skillManager.GetSkill(index);
            if (skill == null) return;

            if (slots[index].iconImage != null && skill.skillIcon != null) slots[index].iconImage.sprite = skill.skillIcon;
            if (slots[index].manaCostText != null) slots[index].manaCostText.text = $"{skill.manaCost:0}";
            if (slots[index].lockedOverlay != null) slots[index].lockedOverlay.SetActive(!_skillManager.IsSkillUnlocked(index));
        }

        private void HandleCooldownUpdated(int slotIndex, float remaining, float total)
        {
            if (slotIndex < 0 || slotIndex >= slots.Length) return;
            bool onCooldown = remaining > 0.01f;

            if (slots[slotIndex].cooldownFillImage != null)
            {
                slots[slotIndex].cooldownFillImage.fillAmount = total > 0f ? Mathf.Clamp01(remaining / total) : 0f;
            }
            if (slots[slotIndex].cooldownText != null)
            {
                slots[slotIndex].cooldownText.text = onCooldown ? $"{remaining:0.0}s" : string.Empty;
            }
        }
    }
}
