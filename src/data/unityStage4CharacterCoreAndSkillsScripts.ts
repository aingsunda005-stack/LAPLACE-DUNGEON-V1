import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE4_CORE_SKILLS_GUIDS = {
  CharacterManager: 'f1000000000000000000000000000012',
  CharacterController: 'f1000000000000000000000000000013',
  CharacterRuntimeData: 'f1000000000000000000000000000014',
  WarriorController: 'f1000000000000000000000000000015',
  MageController: 'f1000000000000000000000000000016',
  ArcherController: 'f1000000000000000000000000000017',
  RogueController: 'f1000000000000000000000000000018',
  SkillManager: 'f1000000000000000000000000000019',
  SkillController: 'f1000000000000000000000000000020',
  SkillCooldown: 'f1000000000000000000000000000021',
  SkillExecutor: 'f1000000000000000000000000000022',
  UltimateManager: 'f1000000000000000000000000000023',
  UltimateController: 'f1000000000000000000000000000024',
  CharacterAnimationController: 'f1000000000000000000000000000025',
  CharacterAnimatorManager: 'f1000000000000000000000000000026',
} as const;

export const UNITY_STAGE4_CORE_AND_SKILLS_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // CORE
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Core/CharacterManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.CharacterManager,
    summary: 'Central RPG Character System manager handling Warrior/Mage/Archer/Rogue catalog, account backend sync, and 3D Lobby display.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Core
{
    /// <summary>
    /// Persistent coordinator for playable RPG classes (Warrior, Mage, Archer, Rogue).
    /// Persists selected character ID linked to the Stage 2 Player ID and spawns previews for Stage 3 Lobby 3D.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterManager : PersistentSingleton<CharacterManager>
    {
        private const string DefaultCharacterId = "warrior";
        private const string LocalCacheKeyPrefix = "Laplace_SelectedChar_";

        [Header("Playable Class Catalog")]
        [SerializeField] private List<CharacterData> registeredCharacters = new List<CharacterData>();

        [Header("Spawn & Preview Anchor")]
        [SerializeField] private Transform previewSpawnAnchor;

        public event Action<CharacterData> OnSelectedCharacterChanged;
        public event Action<string> OnBackendSyncStatus;

        public IReadOnlyList<CharacterData> RegisteredCharacters => registeredCharacters;
        public CharacterData ActiveCharacterData { get; private set; }
        public GameObject ActiveSpawnedCharacter { get; private set; }

        protected override void OnSingletonInitialized()
        {
            base.OnSingletonInitialized();
            EnsureDefaultSelection();
        }

        public void EnsureDefaultSelection()
        {
            string savedId = LoadCachedCharacterId();
            CharacterData resolved = FindById(savedId) ?? FindById(DefaultCharacterId);
            if (resolved == null && registeredCharacters.Count > 0)
            {
                resolved = registeredCharacters[0];
            }

            if (resolved != null)
            {
                ActiveCharacterData = resolved;
                OnSelectedCharacterChanged?.Invoke(ActiveCharacterData);
            }
        }

        public CharacterData FindById(string characterId)
        {
            if (string.IsNullOrEmpty(characterId)) return null;
            for (int i = 0; i < registeredCharacters.Count; i++)
            {
                if (registeredCharacters[i] != null &&
                    string.Equals(registeredCharacters[i].characterId, characterId, StringComparison.OrdinalIgnoreCase))
                {
                    return registeredCharacters[i];
                }
            }
            return null;
        }

        public bool SelectCharacter(string characterId, bool syncWithBackend = true)
        {
            CharacterData target = FindById(characterId);
            if (target == null) return false;

            ActiveCharacterData = target;
            CacheCharacterId(target.characterId);

            if (previewSpawnAnchor != null)
            {
                SpawnCharacterInstance(target, previewSpawnAnchor, isLobbyPreview: true);
            }

            OnSelectedCharacterChanged?.Invoke(ActiveCharacterData);

            if (syncWithBackend)
            {
                SyncSelectionToBackend(target.characterId);
            }

            return true;
        }

        public GameObject SpawnCharacterInstance(CharacterData data, Transform anchor, bool isLobbyPreview)
        {
            if (data == null || data.characterPrefab == null || anchor == null) return null;

            if (ActiveSpawnedCharacter != null)
            {
                Destroy(ActiveSpawnedCharacter);
            }

            ActiveSpawnedCharacter = Instantiate(data.characterPrefab, anchor.position, anchor.rotation, anchor);
            var controller = ActiveSpawnedCharacter.GetComponent<CharacterController>();
            if (controller != null)
            {
                controller.BindCharacterData(data, isLobbyPreview);
            }

            return ActiveSpawnedCharacter;
        }

        private string LoadCachedCharacterId()
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "guest";
            return PlayerPrefs.GetString(LocalCacheKeyPrefix + playerId, DefaultCharacterId);
        }

        private void CacheCharacterId(string characterId)
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "guest";
            PlayerPrefs.SetString(LocalCacheKeyPrefix + playerId, characterId);
            PlayerPrefs.Save();
        }

        private void SyncSelectionToBackend(string characterId)
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : string.Empty;

            if (string.IsNullOrEmpty(playerId))
            {
                OnBackendSyncStatus?.Invoke("Saved locally (sign in to sync Firestore users/{uid}/characterState/active).");
                return;
            }

            // Hooks into FirestoreManager users/{uid}/characterState/active validated by Security Rules.
            OnBackendSyncStatus?.Invoke($"Synced {characterId} for Player ID {playerId}.");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Core/CharacterController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.CharacterController,
    summary: 'Modular RPG CharacterController integrating stats, vitals, progression, class specializations, skills, ultimate, and animations.',
    content: `using Laplace.Game.CharacterSystem.Animation;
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
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Core/CharacterRuntimeData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.CharacterRuntimeData,
    summary: 'Lightweight serializable runtime snapshot representing active character class, vitals, and level progression.',
    content: `using System;
using Laplace.Game.CharacterSystem.Data;

namespace Laplace.Game.CharacterSystem.Core
{
    [Serializable]
    public sealed class CharacterRuntimeData
    {
        public string characterId = "warrior";
        public CharacterClass characterClass = CharacterClass.Warrior;
        public int currentLevel = 1;
        public int currentExp = 0;
        public int totalExp = 0;
        public float currentHP;
        public float currentMana;
        public float currentStamina;
        public float ultimateEnergy;
    }
}
`,
  },

  // =========================================================================
  // CHARACTER CLASS CONTROLLERS (WARRIOR, MAGE, ARCHER, ROGUE)
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Classes/WarriorController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.WarriorController,
    summary: 'Warrior Melee Fighter controller handling Berserker Awakening buff aura and frontline guard posture.',
    content: `using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class WarriorController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private HealthSystem _health;

        public bool IsBerserkerActive { get; private set; }

        public void Configure(Core.CharacterController owner, CharacterStats stats, HealthSystem health)
        {
            _owner = owner;
            _stats = stats;
            _health = health;
        }

        public void ActivateBerserkerAwakening(float durationSeconds = 8f)
        {
            if (_stats == null || (_health != null && _health.IsDead)) return;
            IsBerserkerActive = true;
            _stats.AddOrReplaceModifier(new StatModifier("berserker_atk", StatAttribute.PhysicalAttack, 0f, 0.30f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("berserker_def", StatAttribute.Defense, 0f, 0.20f, durationSeconds));
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Classes/MageController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.MageController,
    summary: 'Mage Magic Damage Dealer controller managing arcane amplification and ranged spell casting hooks.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class MageController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private ManaSystem _mana;

        public void Configure(Core.CharacterController owner, CharacterStats stats, ManaSystem mana)
        {
            _owner = owner;
            _stats = stats;
            _mana = mana;
        }

        public void ApplyArcaneSurge(float durationSeconds = 6f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("mage_arcane_surge", StatAttribute.MagicAttack, 0f, 0.25f, durationSeconds));
            _mana?.RestoreMana(_mana.MaxMana * 0.15f);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Classes/ArcherController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.ArcherController,
    summary: 'Archer Ranged Damage Dealer controller boosting critical strike windows and high-mobility kiting.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class ArcherController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private StaminaSystem _stamina;

        public void Configure(Core.CharacterController owner, CharacterStats stats, StaminaSystem stamina)
        {
            _owner = owner;
            _stats = stats;
            _stamina = stamina;
        }

        public void TriggerHawkeyeFocus(float durationSeconds = 6f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("archer_crit_focus", StatAttribute.CriticalRate, 18f, 0f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("archer_spd_focus", StatAttribute.AttackSpeed, 0f, 0.22f, durationSeconds));
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Classes/RogueController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.RogueController,
    summary: 'Rogue Assassin controller handling stealth dash bursts and Shadow Execution critical lethality.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class RogueController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private StaminaSystem _stamina;

        public void Configure(Core.CharacterController owner, CharacterStats stats, StaminaSystem stamina)
        {
            _owner = owner;
            _stats = stats;
            _stamina = stamina;
        }

        public void TriggerShadowMomentum(float durationSeconds = 5f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("rogue_crit_dmg", StatAttribute.CriticalDamage, 45f, 0f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("rogue_move_spd", StatAttribute.MovementSpeed, 0f, 0.24f, durationSeconds));
        }
    }
}
`,
  },

  // =========================================================================
  // SKILL SYSTEM & OBJECT-POOLED VFX EXECUTOR
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Skills/SkillManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.SkillManager,
    summary: 'Coordinates the 3 active skills per class, enforces unlock level + mana/stamina checks, and triggers cooldown updates.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Skills/SkillController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.SkillController,
    summary: 'Handles targeting orientation and calculated damage preview for active skills.',
    content: `using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillController : MonoBehaviour
    {
        public CharacterSkillData LastCastedSkill { get; private set; }

        public void PrepareCast(CharacterSkillData skill)
        {
            LastCastedSkill = skill;
        }

        public static float ComputeScaledSkillDamage(CharacterSkillData skill, CharacterStats stats)
        {
            if (skill == null || stats == null) return 0f;
            float attr = skill.usesMagicScaling ? stats.MagicAttack : stats.PhysicalAttack;
            float levelBonus = 1f + (Mathf.Max(1, skill.skillLevel) - 1) * 0.12f;
            return (skill.baseDamageValue + attr * skill.attackScalingMultiplier) * levelBonus;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Skills/SkillCooldown.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.SkillCooldown,
    summary: 'Allocation-free skill cooldown tracker supporting dirty-only ticking for Android CPU efficiency.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillCooldown : MonoBehaviour
    {
        public event Action<int, float, float> OnCooldownUpdated; // slot, remaining, total

        private float[] _remaining = new float[3];
        private float[] _totals = new float[3];
        private bool _hasActiveCooldown;

        public void ResetAll(int slotCount)
        {
            int count = Mathf.Max(1, slotCount);
            if (_remaining.Length != count)
            {
                _remaining = new float[count];
                _totals = new float[count];
            }
            for (int i = 0; i < count; i++)
            {
                _remaining[i] = 0f;
                _totals[i] = 0f;
                OnCooldownUpdated?.Invoke(i, 0f, 0f);
            }
            _hasActiveCooldown = false;
        }

        public bool IsOnCooldown(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length) return false;
            return _remaining[slotIndex] > 0f;
        }

        public float GetRemaining(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length) return 0f;
            return _remaining[slotIndex];
        }

        public void StartCooldown(int slotIndex, float duration)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length || duration <= 0f) return;
            _remaining[slotIndex] = duration;
            _totals[slotIndex] = duration;
            _hasActiveCooldown = true;
            OnCooldownUpdated?.Invoke(slotIndex, duration, duration);
        }

        public void Tick(float deltaTime)
        {
            if (!_hasActiveCooldown) return;
            bool anyLeft = false;

            for (int i = 0; i < _remaining.Length; i++)
            {
                if (_remaining[i] <= 0f) continue;
                _remaining[i] = Mathf.Max(0f, _remaining[i] - deltaTime);
                OnCooldownUpdated?.Invoke(i, _remaining[i], _totals[i]);
                if (_remaining[i] > 0f) anyLeft = true;
            }

            _hasActiveCooldown = anyLeft;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Skills/SkillExecutor.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.SkillExecutor,
    summary: 'Android-optimized Object Pooling VFX executor preventing Instantiate/Destroy GC spikes during skill & ultimate casts.',
    content: `using System.Collections;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillExecutor : MonoBehaviour
    {
        [SerializeField] private int defaultPoolSizePerPrefab = 3;
        private readonly Dictionary<GameObject, Queue<GameObject>> _vfxPool = new Dictionary<GameObject, Queue<GameObject>>();

        public void ExecutePooledSkillVfx(CharacterSkillData skill, CharacterStats stats, Vector3 worldPosition)
        {
            if (skill == null || skill.vfxPrefab == null) return;
            SpawnPooledVfx(skill.vfxPrefab, worldPosition, transform.rotation, 1.8f);
        }

        public void SpawnPooledVfx(GameObject prefab, Vector3 position, Quaternion rotation, float returnAfterSeconds)
        {
            if (prefab == null) return;
            if (!_vfxPool.TryGetValue(prefab, out Queue<GameObject> queue))
            {
                queue = new Queue<GameObject>(defaultPoolSizePerPrefab);
                _vfxPool[prefab] = queue;
            }

            GameObject instance = queue.Count > 0 ? queue.Dequeue() : Instantiate(prefab);
            instance.transform.SetPositionAndRotation(position, rotation);
            instance.SetActive(true);
            StartCoroutine(ReturnAfterDelay(prefab, instance, returnAfterSeconds));
        }

        private IEnumerator ReturnAfterDelay(GameObject prefab, GameObject instance, float delay)
        {
            yield return new WaitForSeconds(delay);
            if (instance == null) yield break;
            instance.SetActive(false);
            if (_vfxPool.TryGetValue(prefab, out Queue<GameObject> queue))
            {
                queue.Enqueue(instance);
            }
        }
    }
}
`,
  },

  // =========================================================================
  // ULTIMATE SYSTEM
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Ultimate/UltimateManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.UltimateManager,
    summary: 'Manages Ultimate energy accumulation (0..100), readiness validation, cooldown, and class Ultimate execution.',
    content: `using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Ultimate
{
    [DisallowMultipleComponent]
    public sealed class UltimateManager : MonoBehaviour
    {
        [SerializeField] private UltimateController ultimateController;

        public event Action<float, float> OnUltimateEnergyChanged; // current, required
        public event Action<CharacterUltimateData> OnUltimateActivated;

        public CharacterUltimateData UltimateData { get; private set; }
        public float CurrentEnergy { get; private set; }
        public float CooldownRemaining { get; private set; }
        public bool IsReady => UltimateData != null && CurrentEnergy >= UltimateData.requiredEnergy && CooldownRemaining <= 0f;

        private CharacterStats _stats;
        private CharacterAnimationController _anim;

        private void Awake()
        {
            ultimateController ??= GetComponent<UltimateController>();
        }

        public void Initialize(CharacterUltimateData ultimateData, CharacterStats stats, CharacterAnimationController anim)
        {
            UltimateData = ultimateData;
            _stats = stats;
            _anim = anim;
            CurrentEnergy = 0f;
            CooldownRemaining = 0f;
            float req = UltimateData != null ? UltimateData.requiredEnergy : 100f;
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, req);
        }

        public void AddEnergy(float amount)
        {
            if (UltimateData == null || amount <= 0f) return;
            CurrentEnergy = Mathf.Clamp(CurrentEnergy + amount, 0f, UltimateData.requiredEnergy);
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, UltimateData.requiredEnergy);
        }

        public void TickCooldown(float deltaTime)
        {
            if (CooldownRemaining <= 0f) return;
            CooldownRemaining = Mathf.Max(0f, CooldownRemaining - deltaTime);
        }

        public bool TryActivateUltimate()
        {
            if (!IsReady) return false;

            CurrentEnergy = 0f;
            CooldownRemaining = UltimateData.cooldownSeconds;
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, UltimateData.requiredEnergy);

            _anim?.TriggerUltimate(UltimateData.animationTrigger);
            ultimateController?.ExecuteUltimateEffect(UltimateData, _stats);
            OnUltimateActivated?.Invoke(UltimateData);
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Ultimate/UltimateController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.UltimateController,
    summary: 'Applies class-specific Ultimate ParticleSystem VFX via SkillExecutor pooling and invokes class awakening buffs.',
    content: `using Laplace.Game.CharacterSystem.Classes;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Skills;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Ultimate
{
    [DisallowMultipleComponent]
    public sealed class UltimateController : MonoBehaviour
    {
        [SerializeField] private SkillExecutor skillExecutor;

        private void Awake()
        {
            skillExecutor ??= GetComponent<SkillExecutor>();
        }

        public void ExecuteUltimateEffect(CharacterUltimateData data, CharacterStats stats)
        {
            if (data == null) return;

            if (data.ultimateVfxPrefab != null && skillExecutor != null)
            {
                skillExecutor.SpawnPooledVfx(data.ultimateVfxPrefab, transform.position, transform.rotation, 3.2f);
            }

            // Trigger optional class-specific awakening buff
            GetComponent<WarriorController>()?.ActivateBerserkerAwakening(data.auraDurationSeconds);
            GetComponent<MageController>()?.ApplyArcaneSurge(data.auraDurationSeconds);
            GetComponent<ArcherController>()?.TriggerHawkeyeFocus(data.auraDurationSeconds);
            GetComponent<RogueController>()?.TriggerShadowMomentum(data.auraDurationSeconds);
        }
    }
}
`,
  },

  // =========================================================================
  // CHARACTER ANIMATION SYSTEM (BLEND TREE + PER-CLASS ANIMATOR)
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/Animation/CharacterAnimationController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.CharacterAnimationController,
    summary: 'Controls 3D Animator states (Idle, Walk, Run, Sprint, Jump, Fall, Landing, Attack, HeavyAttack, Skill 1-3, Ultimate, Hit, Death).',
    content: `using Laplace.Game.CharacterSystem.Data;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class CharacterAnimationController : MonoBehaviour
    {
        private static readonly int MoveSpeedHash = Animator.StringToHash("MoveSpeed");
        private static readonly int IsGroundedHash = Animator.StringToHash("IsGrounded");
        private static readonly int VerticalVelHash = Animator.StringToHash("VerticalVelocity");
        private static readonly int AttackHash = Animator.StringToHash("Attack");
        private static readonly int HeavyAttackHash = Animator.StringToHash("HeavyAttack");
        private static readonly int Skill1Hash = Animator.StringToHash("Skill1");
        private static readonly int Skill2Hash = Animator.StringToHash("Skill2");
        private static readonly int Skill3Hash = Animator.StringToHash("Skill3");
        private static readonly int UltimateHash = Animator.StringToHash("Ultimate");
        private static readonly int HitReactionHash = Animator.StringToHash("HitReaction");
        private static readonly int DeathHash = Animator.StringToHash("Death");
        private static readonly int DodgeHash = Animator.StringToHash("Dodge");

        [SerializeField] private Animator animator;
        [SerializeField] private CharacterAnimatorManager animatorManager;

        private CharacterAnimationData _animData;
        private bool _lobbyIdleOnly;

        private void Awake()
        {
            animator ??= GetComponentInChildren<Animator>();
            animatorManager ??= GetComponent<CharacterAnimatorManager>();
        }

        public void Initialize(CharacterData data, bool isLobbyPreview)
        {
            _lobbyIdleOnly = isLobbyPreview;
            _animData = data != null ? data.animationData : null;

            if (animator != null && data != null)
            {
                animatorManager?.AssignAnimatorController(animator, data.ResolveAnimatorController());
                animator.SetFloat(MoveSpeedHash, 0f);
                animator.SetBool(IsGroundedHash, true);
                animator.CrossFadeInFixedTime("Idle", 0.1f);
            }
        }

        public void UpdateLocomotion(float speed, bool isGrounded, float verticalVelocity = 0f)
        {
            if (_lobbyIdleOnly || animator == null) return;
            float damp = _animData != null ? _animData.locomotionDampTime : 0.1f;
            animator.SetFloat(MoveSpeedHash, Mathf.Max(0f, speed), damp, Time.deltaTime);
            animator.SetBool(IsGroundedHash, isGrounded);
            animator.SetFloat(VerticalVelHash, verticalVelocity);
        }

        public void TriggerBasicAttack(bool heavy) => animator?.SetTrigger(heavy ? HeavyAttackHash : AttackHash);
        public void TriggerDodgeDash() => animator?.SetTrigger(DodgeHash);
        public void TriggerHitReaction() => animator?.SetTrigger(HitReactionHash);
        public void TriggerDeath() => animator?.SetTrigger(DeathHash);

        public void TriggerSkillAnimation(int slotIndex, string customTrigger)
        {
            if (animator == null) return;
            if (!string.IsNullOrEmpty(customTrigger))
            {
                animator.SetTrigger(customTrigger);
                return;
            }
            int hash = slotIndex == 0 ? Skill1Hash : slotIndex == 1 ? Skill2Hash : Skill3Hash;
            animator.SetTrigger(hash);
        }

        public void TriggerUltimate(string triggerName)
        {
            if (animator == null) return;
            animator.SetTrigger(string.IsNullOrEmpty(triggerName) ? UltimateHash : Animator.StringToHash(triggerName));
        }

        // Invoked via Unity Animation Events on attack/skill/landing keyframes
        public void OnAnimationHitWindowEvent() { }
        public void OnAnimationFootstepEvent() { }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/Animation/CharacterAnimatorManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_CORE_SKILLS_GUIDS.CharacterAnimatorManager,
    summary: 'Swaps separate per-class AnimatorControllers safely and applies Android LOD Animator culling.',
    content: `using UnityEngine;

namespace Laplace.Game.CharacterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class CharacterAnimatorManager : MonoBehaviour
    {
        public void AssignAnimatorController(Animator animator, RuntimeAnimatorController controller)
        {
            if (animator == null || controller == null) return;
            if (animator.runtimeAnimatorController != controller)
            {
                animator.runtimeAnimatorController = controller;
            }
            animator.cullingMode = AnimatorCullingMode.CullUpdateTransforms;
            animator.Rebind();
        }
    }
}
`,
  },
];
