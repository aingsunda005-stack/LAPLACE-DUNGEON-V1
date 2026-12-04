using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Progression;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillManager : MonoBehaviour
    {
        [SerializeField] private SkillController skillController;
        [SerializeField] private SkillCooldown cooldownTracker;
        [SerializeField] private SkillExecutor skillExecutor;

        public event Action<int, CharacterSkillData> OnSkillActivated;

        private CharacterSkillData[] _skills = new CharacterSkillData[3];
        private CharacterStats _stats;
        private ManaSystem _mana;
        private StaminaSystem _stamina;
        private CharacterAnimationController _anim;
        private CharacterLevelSystem _levelSystem;

        public CharacterSkillData[] Skills => _skills;
        public SkillCooldown CooldownTracker => cooldownTracker;

        private void Awake()
        {
            skillController ??= GetComponent<SkillController>();
            cooldownTracker ??= GetComponent<SkillCooldown>();
            skillExecutor ??= GetComponent<SkillExecutor>();
        }

        public void Initialize(
            CharacterSkillData[] skills,
            CharacterStats stats,
            ManaSystem mana,
            StaminaSystem stamina,
            CharacterAnimationController anim,
            CharacterLevelSystem levelSystem)
        {
            _skills = skills ?? new CharacterSkillData[3];
            _stats = stats;
            _mana = mana;
            _stamina = stamina;
            _anim = anim;
            _levelSystem = levelSystem;
            cooldownTracker?.ResetAll(_skills.Length);
        }

        public void TickCooldowns(float deltaTime)
        {
            cooldownTracker?.Tick(deltaTime);
        }

        public bool CanActivateSkill(int slotIndex, out string reason)
        {
            reason = string.Empty;
            if (slotIndex < 0 || slotIndex >= _skills.Length || _skills[slotIndex] == null)
            {
                reason = "Skill slot is unassigned.";
                return false;
            }

            CharacterSkillData skill = _skills[slotIndex];
            int charLevel = _levelSystem != null ? _levelSystem.CurrentLevel : 1;
            if (charLevel < skill.unlockRequiredCharacterLevel)
            {
                reason = $"Unlocks at Level {skill.unlockRequiredCharacterLevel}.";
                return false;
            }

            if (cooldownTracker != null && cooldownTracker.IsOnCooldown(slotIndex))
            {
                reason = "Skill is recharging.";
                return false;
            }

            if (_mana != null && !_mana.HasEnoughMana(skill.manaCost))
            {
                reason = "Insufficient Mana.";
                return false;
            }

            if (_stamina != null && skill.staminaCost > 0f && !_stamina.CanPerformAction(skill.staminaCost))
            {
                reason = "Insufficient Stamina.";
                return false;
            }

            return true;
        }

        public bool TryActivateSkill(int slotIndex)
        {
            if (!CanActivateSkill(slotIndex, out _)) return false;

            CharacterSkillData skill = _skills[slotIndex];
            if (_mana != null && skill.manaCost > 0f && !_mana.TryConsumeMana(skill.manaCost)) return false;
            if (_stamina != null && skill.staminaCost > 0f && !_stamina.TryConsumeStamina(skill.staminaCost)) return false;

            cooldownTracker?.StartCooldown(slotIndex, skill.cooldownSeconds);
            skillController?.PrepareCast(skill);
            _anim?.TriggerSkillAnimation(slotIndex, skill.animationTrigger);
            skillExecutor?.ExecutePooledSkillVfx(skill, _stats, transform.position + transform.forward * 1.1f);

            OnSkillActivated?.Invoke(slotIndex, skill);
            return true;
        }
    }
}
