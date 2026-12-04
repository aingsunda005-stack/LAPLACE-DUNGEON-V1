using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Classes;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Progression;
using Laplace.Game.CharacterSystem.Skills;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CharacterSystem.Ultimate;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Core
{
    /// <summary>
    /// Root controller attached to RPG character prefabs. Coordinates modular subsystems
    /// and switches cleanly between Lobby Idle Preview mode and Action RPG Runtime mode.
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(CharacterStats))]
    [RequireComponent(typeof(HealthSystem))]
    [RequireComponent(typeof(ManaSystem))]
    [RequireComponent(typeof(StaminaSystem))]
    public sealed class CharacterController : MonoBehaviour
    {
        [Header("Core Subsystems")]
        [SerializeField] private CharacterStats stats;
        [SerializeField] private HealthSystem health;
        [SerializeField] private ManaSystem mana;
        [SerializeField] private StaminaSystem stamina;
        [SerializeField] private CharacterLevelSystem levelSystem;
        [SerializeField] private CharacterEXPSystem expSystem;
        [SerializeField] private SkillManager skillManager;
        [SerializeField] private UltimateManager ultimateManager;
        [SerializeField] private CharacterAnimationController animationController;

        public CharacterData CharacterData { get; private set; }
        public CharacterRuntimeData RuntimeData { get; private set; } = new CharacterRuntimeData();
        public bool IsLobbyPreview { get; private set; }

        private bool _isSprinting;

        private void Awake()
        {
            ResolveComponents();
        }

        private void Update()
        {
            if (IsLobbyPreview || health == null || health.IsDead) return;

            float dt = Time.deltaTime;
            stats?.TickTimedModifiers(dt);
            health?.TickRegeneration(dt);
            mana?.TickRegeneration(dt);

            if (_isSprinting)
            {
                if (!stamina.TrySprintStep(dt))
                {
                    _isSprinting = false;
                }
            }
            else
            {
                stamina?.TickRegeneration(dt);
            }

            skillManager?.TickCooldowns(dt);
            ultimateManager?.TickCooldown(dt);
        }

        public void BindCharacterData(CharacterData data, bool isLobbyPreview, int savedLevel = 1, int savedExp = 0, int savedTotalExp = 0)
        {
            ResolveComponents();
            CharacterData = data;
            IsLobbyPreview = isLobbyPreview;

            if (data == null || data.characterStats == null) return;

            stats.Initialize(data.characterStats, savedLevel);
            levelSystem?.Initialize(stats, expSystem, savedLevel, savedExp, savedTotalExp);

            health.Initialize(stats.MaxHP, data.characterStats.hpRegenPerSecond, true);
            mana.Initialize(stats.MaxMana, data.characterStats.manaRegenPerSecond, true);
            stamina.Initialize(stats.MaxStamina, data.characterStats.staminaRegenPerSecond, data.characterStats.staminaRegenDelaySeconds, true);

            stats.OnStatsRecalculated += HandleStatsRecalculated;

            skillManager?.Initialize(data.characterSkills, stats, mana, stamina, animationController, levelSystem);
            ultimateManager?.Initialize(data.ultimateSkill, stats, animationController);
            animationController?.Initialize(data, isLobbyPreview);

            BindClassSpecialization(data.characterClass);
            SyncRuntimeSnapshot();
        }

        public void SetSprinting(bool sprinting)
        {
            if (IsLobbyPreview || health.IsDead)
            {
                _isSprinting = false;
                return;
            }
            _isSprinting = sprinting && stamina.CurrentStamina > 1f;
            animationController?.UpdateLocomotion(_isSprinting ? stats.MovementSpeed * 1.38f : 0f, true);
        }

        public bool TryDodgeOrDash(StaminaActionType action)
        {
            if (IsLobbyPreview || health.IsDead) return false;
            float cost = stamina.GetActionCost(action);
            if (!stamina.TryConsumeStamina(cost)) return false;

            animationController?.TriggerDodgeDash();
            return true;
        }

        private void HandleStatsRecalculated()
        {
            health?.UpdateMaxHealth(stats.MaxHP);
            mana?.UpdateMaxMana(stats.MaxMana);
            stamina?.UpdateMaxStamina(stats.MaxStamina);
            SyncRuntimeSnapshot();
        }

        private void SyncRuntimeSnapshot()
        {
            RuntimeData.characterId = CharacterData != null ? CharacterData.characterId : "warrior";
            RuntimeData.characterClass = CharacterData != null ? CharacterData.characterClass : CharacterClass.Warrior;
            RuntimeData.currentLevel = levelSystem != null ? levelSystem.CurrentLevel : 1;
            RuntimeData.currentHP = health.CurrentHP;
            RuntimeData.currentMana = mana.CurrentMana;
            RuntimeData.currentStamina = stamina.CurrentStamina;
        }

        private void BindClassSpecialization(CharacterClass charClass)
        {
            switch (charClass)
            {
                case CharacterClass.Warrior:
                    GetComponent<WarriorController>()?.Configure(this, stats, health);
                    break;
                case CharacterClass.Mage:
                    GetComponent<MageController>()?.Configure(this, stats, mana);
                    break;
                case CharacterClass.Archer:
                    GetComponent<ArcherController>()?.Configure(this, stats, stamina);
                    break;
                case CharacterClass.Rogue:
                    GetComponent<RogueController>()?.Configure(this, stats, stamina);
                    break;
            }
        }

        private void ResolveComponents()
        {
            stats ??= GetComponent<CharacterStats>();
            health ??= GetComponent<HealthSystem>();
            mana ??= GetComponent<ManaSystem>();
            stamina ??= GetComponent<StaminaSystem>();
            levelSystem ??= GetComponent<CharacterLevelSystem>();
            expSystem ??= GetComponent<CharacterEXPSystem>();
            skillManager ??= GetComponent<SkillManager>();
            ultimateManager ??= GetComponent<UltimateManager>();
            animationController ??= GetComponent<CharacterAnimationController>();
        }
    }
}
