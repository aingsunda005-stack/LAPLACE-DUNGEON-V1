import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE7_CORE_AI_GUIDS = {
  MonsterData: 'f7000000000000000000000000000001',
  MonsterStatsData: 'f7000000000000000000000000000002',
  MonsterAttackData: 'f7000000000000000000000000000003',
  MonsterLootData: 'f7000000000000000000000000000004',
  MonsterAIData: 'f7000000000000000000000000000005',
  BossPhaseData: 'f7000000000000000000000000000006',
  MonsterStateMachine: 'f7000000000000000000000000000007',
  MonsterController: 'f7000000000000000000000000000008',
  MonsterManager: 'f7000000000000000000000000000009',
  MonsterSpawnPoint: 'f7000000000000000000000000000010',
  MonsterSpawnManager: 'f7000000000000000000000000000011',
  MonsterDetection: 'f7000000000000000000000000000012',
  MonsterPatrolAI: 'f7000000000000000000000000000013',
  MonsterChaseAI: 'f7000000000000000000000000000014',
  MonsterAttackAI: 'f7000000000000000000000000000015',
  MonsterDefenseAI: 'f7000000000000000000000000000016',
} as const;

export const UNITY_STAGE7_MONSTER_CORE_AI_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // DATA (ScriptableObjects)
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Data/MonsterData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterData,
    summary: 'Master ScriptableObject linking Monster ID, Type, Prefab, Stats, Attack, Loot Table, AI tuning, and AnimatorController.',
    content: `using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum MonsterTier
    {
        Normal,
        Elite,
        MiniBoss,
        FinalBoss
    }

    [CreateAssetMenu(
        fileName = "MonsterData_New",
        menuName = "Laplace/Monster System/Monster Data")]
    public sealed class MonsterData : ScriptableObject
    {
        [Header("Identity")]
        public string monsterId = "crimson_ghoul";
        public string monsterName = "Crypt Ghoul Stalker";
        public MonsterTier monsterType = MonsterTier.Normal;
        [Min(1)] public int monsterLevel = 1;
        public GameObject monsterPrefab;
        public Sprite monsterIcon;
        public RuntimeAnimatorController animatorController;

        [Header("Modular Config Assets")]
        public MonsterStatsData statsData;
        public MonsterAttackData attackData;
        public MonsterAIData aiData;
        public MonsterLootData lootTable;
        public BossPhaseData bossPhaseData;

        [Header("Quick Fallback Overrides")]
        [Min(10f)] public float maxHp = 460f;
        [Min(1f)] public float attack = 68f;
        [Min(0f)] public float defense = 42f;
        [Min(0.5f)] public float movementSpeed = 4.1f;
        [Min(2f)] public float detectionRange = 9f;
        [Min(1f)] public float attackRange = 2.35f;
        [Min(0.3f)] public float attackCooldown = 1.85f;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Data/MonsterStatsData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterStatsData,
    summary: 'ScriptableObject configuring Monster HP, Attack, Defense, Stagger/Knockback resistance, and out-of-combat regen.',
    content: `using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [CreateAssetMenu(
        fileName = "MonsterStats_New",
        menuName = "Laplace/Monster System/Monster Stats Data")]
    public sealed class MonsterStatsData : ScriptableObject
    {
        [Header("Vitals & Scaling")]
        [Min(10f)] public float maxHp = 460f;
        [Min(0f)] public float hpPerLevel = 45f;
        [Min(0f)] public float outOfCombatRegenPerSec = 6f;

        [Header("Offense & Defense")]
        [Min(1f)] public float attackPower = 68f;
        [Min(0f)] public float defense = 42f;
        [Range(0f, 0.9f)] public float flatDamageReduction = 0f;

        [Header("Defense & Resistances")]
        public bool canBlock = false;
        [Range(0f, 1f)] public float blockTriggerChance = 0.35f;
        [Range(0.1f, 0.85f)] public float blockMitigation = 0.6f;
        public bool canDodge = false;
        [Range(0f, 1f)] public float staggerResistance = 0.15f;
        [Range(0f, 1f)] public float knockbackResistance = 0.15f;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Data/MonsterAttackData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterAttackData,
    summary: 'ScriptableObject defining melee, ranged, heavy, and area attack patterns, telegraph duration, and VFX/SFX hooks.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum MonsterAttackKind
    {
        BasicMelee,
        HeavyStrike,
        RangedBolt,
        AreaShockwave,
        BossUltimate
    }

    [Serializable]
    public struct MonsterAttackPatternConfig
    {
        public string patternId;
        public MonsterAttackKind attackKind;
        public string animatorTrigger;
        [Min(0.5f)] public float rangeMeters;
        [Range(30f, 360f)] public float arcDegrees;
        [Min(0.2f)] public float damageMultiplier;
        [Min(0.2f)] public float cooldownSeconds;
        [Min(0.15f)] public float telegraphDurationSeconds;
        public bool usesMagicDamage;
        public bool causesGuardBreak;
        public float knockbackForce;
        public GameObject projectilePrefab;
        public AudioClip attackSfx;
    }

    [CreateAssetMenu(
        fileName = "MonsterAttack_New",
        menuName = "Laplace/Monster System/Monster Attack Data")]
    public sealed class MonsterAttackData : ScriptableObject
    {
        public bool isRangedArchetype = false;
        public float preferredRangedDistance = 7.5f;
        public MonsterAttackPatternConfig[] attackPatterns = new MonsterAttackPatternConfig[1];
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Data/MonsterLootData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterLootData,
    summary: 'ScriptableObject defining weighted rarity loot tables (Common to Legendary), gold range, and Stage 4 Character EXP drops.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    public enum LootRarity
    {
        Common,
        Uncommon,
        Rare,
        Epic,
        Legendary
    }

    [Serializable]
    public struct LootDropEntry
    {
        public string itemId;
        public string itemName;
        public LootRarity rarity;
        [Range(0f, 1f)] public float dropChance;
        [Min(1)] public int minQuantity;
        [Min(1)] public int maxQuantity;
        public Sprite icon;
        public GameObject pickupPrefab;
    }

    [CreateAssetMenu(
        fileName = "MonsterLoot_New",
        menuName = "Laplace/Monster System/Monster Loot Data")]
    public sealed class MonsterLootData : ScriptableObject
    {
        [Header("Currency & EXP")]
        [Min(0)] public int expReward = 95;
        [Min(0)] public int minGold = 18;
        [Min(0)] public int maxGold = 34;
        public bool requireServerVerificationForRareDrops = true;

        [Header("Item Drop Table")]
        public List<LootDropEntry> entries = new List<LootDropEntry>();
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Data/MonsterAIData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterAIData,
    summary: 'ScriptableObject tuning NavMesh patrol/chase speeds, FOV vision cone, lose-target radius, and Android AI update tick.',
    content: `using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [CreateAssetMenu(
        fileName = "MonsterAI_New",
        menuName = "Laplace/Monster System/Monster AI Data")]
    public sealed class MonsterAIData : ScriptableObject
    {
        [Header("Vision & Detection")]
        [Min(2f)] public float detectionRadius = 9f;
        [Range(30f, 360f)] public float fieldOfViewDegrees = 135f;
        [Min(5f)] public float loseTargetDistance = 16f;
        [Min(0f)] public float sixthSenseProximityRadius = 2.2f;

        [Header("NavMesh Movement")]
        [Min(0.5f)] public float patrolSpeed = 2.1f;
        [Min(1f)] public float chaseSpeed = 4.1f;
        [Min(0f)] public float waypointWaitSeconds = 1.2f;
        public bool useRandomPatrol = false;

        [Header("Android Performance")]
        [Range(0.05f, 0.4f)] public float aiTickIntervalSeconds = 0.1f;
        [Min(1f)] public float maxChaseRadiusFromSpawn = 20f;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Data/BossPhaseData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.BossPhaseData,
    summary: 'ScriptableObject configuring Mini Boss & Final Boss phases, transition invulnerability, defensive phases, and enrage.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [Serializable]
    public struct BossPhaseDefinition
    {
        public string phaseName;
        [Range(1, 3)] public int phaseNumber;
        [Range(5f, 100f)] public float triggerHpPercent;
        [Min(0.5f)] public float damageMultiplier;
        [Min(0.5f)] public float speedMultiplier;
        [Min(0.4f)] public float cooldownMultiplier;
        public bool activateDefensiveShield;
        [Min(0f)] public float transitionInvulnerableSeconds;
        public string phaseAbilityName;
    }

    [CreateAssetMenu(
        fileName = "BossPhase_New",
        menuName = "Laplace/Monster System/Boss Phase Data")]
    public sealed class BossPhaseData : ScriptableObject
    {
        public bool isFinalBoss = false;
        [Range(5f, 40f)] public float enrageHpPercent = 20f;
        [Min(1f)] public float enrageDamageMultiplier = 1.25f;
        [Min(1f)] public float enrageSpeedMultiplier = 1.2f;
        public float introDurationSeconds = 1.2f;
        public List<BossPhaseDefinition> phases = new List<BossPhaseDefinition>();
    }
}
`,
  },

  // =========================================================================
  // CORE
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Core/MonsterStateMachine.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterStateMachine,
    summary: 'Modular Monster & Boss State Machine guarding transitions, stopping AI on Dead, and preventing animation conflicts.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Core
{
    public enum MonsterAIState
    {
        Idle,
        Patrol,
        Detecting,
        Chasing,
        Attacking,
        Defending,
        TakingDamage,
        Stunned,
        Returning,
        Dead
    }

    public enum BossAIState
    {
        BossIdle,
        BossIntro,
        BossPhase1,
        BossPhase2,
        BossPhase3,
        BossEnrage,
        BossDefeated
    }

    [DisallowMultipleComponent]
    public sealed class MonsterStateMachine : MonoBehaviour
    {
        public MonsterAIState CurrentState { get; private set; } = MonsterAIState.Idle;
        public BossAIState CurrentBossState { get; private set; } = BossAIState.BossIdle;
        public bool IsDead => CurrentState == MonsterAIState.Dead;

        public event Action<MonsterAIState, MonsterAIState> OnStateChanged;
        public event Action<BossAIState, BossAIState> OnBossStateChanged;

        private float _stateLockTimer;

        public void ResetMachine()
        {
            _stateLockTimer = 0f;
            CurrentState = MonsterAIState.Idle;
            CurrentBossState = BossAIState.BossIdle;
        }

        public void TickLock(float dt)
        {
            if (_stateLockTimer > 0f)
            {
                _stateLockTimer = Mathf.Max(0f, _stateLockTimer - dt);
            }
        }

        public bool TrySetState(MonsterAIState nextState, float lockDuration = 0f, bool forceOverride = false)
        {
            if (CurrentState == MonsterAIState.Dead && nextState != MonsterAIState.Dead)
            {
                return false;
            }

            if (CurrentState == nextState) return true;

            if (!forceOverride && _stateLockTimer > 0f && nextState != MonsterAIState.Dead && nextState != MonsterAIState.Stunned)
            {
                return false;
            }

            MonsterAIState prev = CurrentState;
            CurrentState = nextState;
            _stateLockTimer = Mathf.Max(0f, lockDuration);
            OnStateChanged?.Invoke(prev, nextState);
            return true;
        }

        public void ForceDeath()
        {
            _stateLockTimer = 0f;
            if (CurrentState != MonsterAIState.Dead)
            {
                MonsterAIState prev = CurrentState;
                CurrentState = MonsterAIState.Dead;
                OnStateChanged?.Invoke(prev, MonsterAIState.Dead);
            }

            if (CurrentBossState != BossAIState.BossIdle && CurrentBossState != BossAIState.BossDefeated)
            {
                SetBossState(BossAIState.BossDefeated);
            }
        }

        public void SetBossState(BossAIState nextBossState)
        {
            if (CurrentBossState == BossAIState.BossDefeated && nextBossState != BossAIState.BossDefeated) return;
            if (CurrentBossState == nextBossState) return;
            BossAIState prev = CurrentBossState;
            CurrentBossState = nextBossState;
            OnBossStateChanged?.Invoke(prev, nextBossState);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Core/MonsterController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterController,
    summary: 'Master per-monster AI coordinator driving NavMesh patrol/chase, interval ticks, combat, defense, and pooling lifecycle.',
    content: `using Laplace.Game.MonsterSystem.AI;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Boss;
using Laplace.Game.MonsterSystem.Combat;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.Elite;
using Laplace.Game.MonsterSystem.Loot;
using Laplace.Game.MonsterSystem.Stats;
using Laplace.Game.MonsterSystem.UI;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.Core
{
    [DisallowMultipleComponent]
    public sealed class MonsterController : MonoBehaviour
    {
        [Header("Configuration")]
        [SerializeField] private MonsterData monsterData;

        [Header("Subsystems")]
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterStats stats;
        [SerializeField] private MonsterHealthSystem healthSystem;
        [SerializeField] private MonsterDamageReceiver damageReceiver;
        [SerializeField] private MonsterDetection detection;
        [SerializeField] private MonsterPatrolAI patrolAI;
        [SerializeField] private MonsterChaseAI chaseAI;
        [SerializeField] private MonsterAttackAI attackAI;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private MonsterCombatController combatController;
        [SerializeField] private MonsterLootManager lootManager;
        [SerializeField] private MonsterAnimationController animationController;
        [SerializeField] private MonsterHealthUI healthUI;
        [SerializeField] private EliteMonsterController eliteController;
        [SerializeField] private BossController bossController;
        [SerializeField] private NavMeshAgent navAgent;

        public MonsterData Data => monsterData;
        public MonsterStateMachine StateMachine => stateMachine;
        public MonsterHealthSystem Health => healthSystem;
        public string SpawnRoomId { get; private set; }

        private Vector3 _spawnOrigin;
        private float _aiTickAccumulator;
        private float _tickInterval = 0.1f;

        private void Awake()
        {
            if (stateMachine == null) stateMachine = GetComponent<MonsterStateMachine>();
            if (stats == null) stats = GetComponent<MonsterStats>();
            if (healthSystem == null) healthSystem = GetComponent<MonsterHealthSystem>();
            if (damageReceiver == null) damageReceiver = GetComponent<MonsterDamageReceiver>();
            if (detection == null) detection = GetComponent<MonsterDetection>();
            if (patrolAI == null) patrolAI = GetComponent<MonsterPatrolAI>();
            if (chaseAI == null) chaseAI = GetComponent<MonsterChaseAI>();
            if (attackAI == null) attackAI = GetComponent<MonsterAttackAI>();
            if (defenseAI == null) defenseAI = GetComponent<MonsterDefenseAI>();
            if (combatController == null) combatController = GetComponent<MonsterCombatController>();
            if (lootManager == null) lootManager = GetComponent<MonsterLootManager>();
            if (animationController == null) animationController = GetComponent<MonsterAnimationController>();
            if (healthUI == null) healthUI = GetComponentInChildren<MonsterHealthUI>(true);
            if (navAgent == null) navAgent = GetComponent<NavMeshAgent>();
        }

        public void InitializeMonster(MonsterData data, Vector3 spawnPosition, Transform[] waypoints, Bounds encounterBounds, string roomId)
        {
            monsterData = data != null ? data : monsterData;
            SpawnRoomId = roomId;
            _spawnOrigin = spawnPosition;
            transform.position = spawnPosition;

            if (navAgent != null && navAgent.enabled)
            {
                navAgent.Warp(spawnPosition);
                navAgent.isStopped = false;
            }

            stateMachine?.ResetMachine();
            stats?.Initialize(monsterData);
            healthSystem?.Initialize(stats != null ? stats.MaxHp : monsterData.maxHp);
            detection?.Configure(monsterData.aiData, encounterBounds);
            patrolAI?.Configure(waypoints, monsterData.aiData);
            chaseAI?.Configure(monsterData.aiData, spawnPosition, encounterBounds);
            attackAI?.Configure(monsterData.attackData, stats);
            defenseAI?.Configure(monsterData.statsData);
            lootManager?.Configure(monsterData.lootTable);
            healthUI?.Bind(this);

            _tickInterval = monsterData.aiData != null ? monsterData.aiData.aiTickIntervalSeconds : 0.1f;

            if (monsterData.monsterType == MonsterTier.Elite)
            {
                eliteController?.ActivateEliteAura();
            }

            if (monsterData.monsterType == MonsterTier.MiniBoss || monsterData.monsterType == MonsterTier.FinalBoss)
            {
                bossController?.BeginBossEncounter(this);
            }
            else
            {
                stateMachine?.TrySetState(MonsterAIState.Patrol, 0f, true);
            }

            MonsterManager.Instance?.RegisterActiveMonster(this);
        }

        private void OnEnable()
        {
            if (healthSystem != null)
            {
                healthSystem.OnMonsterDied += HandleMonsterDied;
            }
        }

        private void OnDisable()
        {
            if (healthSystem != null)
            {
                healthSystem.OnMonsterDied -= HandleMonsterDied;
            }
            MonsterManager.Instance?.UnregisterActiveMonster(this);
        }

        private void Update()
        {
            if (stateMachine == null || stateMachine.IsDead) return;

            float dt = Time.deltaTime;
            stateMachine.TickLock(dt);
            attackAI?.TickCooldown(dt);
            defenseAI?.TickDefense(dt);
            bossController?.TickBoss(dt);

            _aiTickAccumulator += dt;
            if (_aiTickAccumulator < _tickInterval) return;

            float aiDt = _aiTickAccumulator;
            _aiTickAccumulator = 0f;
            EvaluateAI(aiDt);
        }

        private void EvaluateAI(float dt)
        {
            if (stateMachine.CurrentState == MonsterAIState.Stunned ||
                stateMachine.CurrentState == MonsterAIState.TakingDamage ||
                stateMachine.CurrentBossState == BossAIState.BossIntro)
            {
                if (navAgent != null && navAgent.enabled) navAgent.isStopped = true;
                return;
            }

            Transform player = detection != null ? detection.DetectTarget(transform) : null;

            if (player != null)
            {
                float dist = Vector3.Distance(transform.position, player.position);
                float range = attackAI != null ? attackAI.GetEffectiveRange() : monsterData.attackRange;

                if (dist <= range)
                {
                    if (navAgent != null && navAgent.enabled) navAgent.isStopped = true;
                    combatController?.FaceTarget(player.position);

                    if (bossController != null)
                    {
                        bossController.ExecuteBossPattern(player);
                    }
                    else
                    {
                        attackAI?.TryAttackTarget(player);
                    }
                }
                else
                {
                    stateMachine.TrySetState(MonsterAIState.Chasing);
                    chaseAI?.ChaseTarget(player.position, navAgent);
                    animationController?.SetMoveSpeed(navAgent != null ? navAgent.velocity.magnitude : 3.5f);
                }
            }
            else if (Vector3.Distance(transform.position, _spawnOrigin) > 1.5f && stateMachine.CurrentState == MonsterAIState.Returning)
            {
                chaseAI?.ReturnToOrigin(navAgent);
                if (Vector3.Distance(transform.position, _spawnOrigin) <= 1.5f)
                {
                    stateMachine.TrySetState(MonsterAIState.Patrol, 0f, true);
                }
            }
            else
            {
                if (stateMachine.CurrentState == MonsterAIState.Chasing)
                {
                    stateMachine.TrySetState(MonsterAIState.Returning, 0f, true);
                    return;
                }

                stateMachine.TrySetState(MonsterAIState.Patrol);
                patrolAI?.TickPatrol(navAgent, dt);
                animationController?.SetMoveSpeed(navAgent != null ? navAgent.velocity.magnitude : 1.8f);
                healthSystem?.RegenerateOutOfCombat(stats != null ? stats.OutOfCombatRegen : 5f, dt);
            }
        }

        private void HandleMonsterDied()
        {
            stateMachine?.ForceDeath();
            if (navAgent != null && navAgent.enabled)
            {
                navAgent.isStopped = true;
                navAgent.ResetPath();
            }

            animationController?.TriggerDeath();
            lootManager?.DropLootOnce(transform.position, monsterData);
            bossController?.NotifyBossDefeated();
            MonsterManager.Instance?.NotifyMonsterDefeated(this);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Core/MonsterManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterManager,
    summary: 'Global Monster & Dungeon Encounter coordinator tracking active monsters, Room Clear events, Boss Locks, and MiniMap alerts.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.Utilities;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Doors;
using Laplace.Game.WorldSystem.Rooms;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Core
{
    [DisallowMultipleComponent]
    public sealed class MonsterManager : PersistentSingleton<MonsterManager>
    {
        [Header("Android Cap")]
        [SerializeField, Min(4)] private int maxConcurrentMonsters = 18;

        [Header("Stage 5 Dungeon Integration")]
        [SerializeField] private DungeonManager dungeonManager;
        [SerializeField] private RoomManager roomManager;
        [SerializeField] private List<DoorController> bossRoomDoors = new List<DoorController>();

        private readonly List<MonsterController> _activeMonsters = new List<MonsterController>();

        public int ActiveMonsterCount => _activeMonsters.Count;
        public bool CanSpawnMoreMonsters => _activeMonsters.Count < maxConcurrentMonsters;
        public bool IsBossEncounterLocked { get; private set; }

        public event Action<MonsterController> OnMonsterSpawned;
        public event Action<MonsterController> OnMonsterDefeated;
        public event Action<string> OnRoomMonstersCleared;
        public event Action OnFinalBossDefeated;

        public void RegisterActiveMonster(MonsterController monster)
        {
            if (monster == null || _activeMonsters.Contains(monster)) return;
            _activeMonsters.Add(monster);
            OnMonsterSpawned?.Invoke(monster);

            if (monster.Data != null && (monster.Data.monsterType == MonsterTier.MiniBoss || monster.Data.monsterType == MonsterTier.FinalBoss))
            {
                SetBossDoorsLocked(true);
            }
        }

        public void UnregisterActiveMonster(MonsterController monster)
        {
            if (monster != null) _activeMonsters.Remove(monster);
        }

        public void NotifyMonsterDefeated(MonsterController monster)
        {
            if (monster == null) return;
            _activeMonsters.Remove(monster);
            OnMonsterDefeated?.Invoke(monster);

            if (monster.Data != null && monster.Data.monsterType == MonsterTier.FinalBoss)
            {
                SetBossDoorsLocked(false);
                OnFinalBossDefeated?.Invoke();
                dungeonManager?.CompleteDungeon();
                WorldManager.Instance?.RaiseWorldBanner("VICTORY — Final Boss Defeated! Dungeon Cleared.");
                return;
            }

            if (monster.Data != null && monster.Data.monsterType == MonsterTier.MiniBoss)
            {
                SetBossDoorsLocked(false);
                WorldManager.Instance?.RaiseWorldBanner("Mini Boss Defeated — Boss Gate Unlocked!");
            }

            if (!string.IsNullOrEmpty(monster.SpawnRoomId) && GetAliveCountInRoom(monster.SpawnRoomId) == 0)
            {
                OnRoomMonstersCleared?.Invoke(monster.SpawnRoomId);
            }
        }

        public int GetAliveCountInRoom(string roomId)
        {
            int count = 0;
            for (int i = 0; i < _activeMonsters.Count; i++)
            {
                var m = _activeMonsters[i];
                if (m != null && !m.StateMachine.IsDead && m.SpawnRoomId == roomId)
                {
                    count++;
                }
            }
            return count;
        }

        public void SetBossDoorsLocked(bool locked)
        {
            IsBossEncounterLocked = locked;
            for (int i = 0; i < bossRoomDoors.Count; i++)
            {
                if (bossRoomDoors[i] != null)
                {
                    if (locked) bossRoomDoors[i].LockDoor();
                    else bossRoomDoors[i].UnlockDoor();
                }
            }
        }
    }
}
`,
  },

  // =========================================================================
  // SPAWN
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Spawn/MonsterSpawnPoint.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterSpawnPoint,
    summary: 'NavMesh-validated spawn anchor holding MonsterData archetype, patrol waypoints, respawn rules, and encounter bounds.',
    content: `using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.Spawn
{
    public sealed class MonsterSpawnPoint : MonoBehaviour
    {
        [Header("Spawn Archetype")]
        public MonsterData monsterData;
        public string roomId = "room_combat_01";
        public bool spawnOnDungeonEnter = true;
        public bool allowRespawn = false;
        [Min(5f)] public float respawnDelaySeconds = 25f;

        [Header("Patrol Route")]
        public Transform[] patrolWaypoints;

        [Header("Encounter Bounds")]
        public Vector3 encounterAreaSize = new Vector3(24f, 8f, 24f);

        public Bounds GetEncounterBounds()
        {
            return new Bounds(transform.position, encounterAreaSize);
        }

        public bool TryGetValidNavMeshPosition(out Vector3 validPosition)
        {
            if (NavMesh.SamplePosition(transform.position, out NavMeshHit hit, 3.0f, NavMesh.AllAreas))
            {
                validPosition = hit.position;
                return true;
            }

            validPosition = transform.position;
            return false;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Spawn/MonsterSpawnManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterSpawnManager,
    summary: 'Object-pooled Monster Spawn Manager enforcing spawn limits, distance activation, timers, VFX, and despawn.',
    content: `using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Spawn
{
    [DisallowMultipleComponent]
    public sealed class MonsterSpawnManager : MonoBehaviour
    {
        [Header("Spawn Configuration")]
        [SerializeField] private List<MonsterSpawnPoint> spawnPoints = new List<MonsterSpawnPoint>();
        [SerializeField] private Transform playerTransform;
        [SerializeField, Min(4f)] private float spawnActivationDistance = 28f;
        [SerializeField, Min(1)] private int maxMonstersPerArea = 8;
        [SerializeField] private float despawnDelayAfterDeath = 4f;
        [SerializeField] private ParticleSystem spawnEffectPrefab;

        private readonly Dictionary<string, Queue<MonsterController>> _poolByArchetype = new Dictionary<string, Queue<MonsterController>>();
        private readonly Dictionary<MonsterSpawnPoint, MonsterController> _activeByPoint = new Dictionary<MonsterSpawnPoint, MonsterController>();
        private readonly Dictionary<MonsterSpawnPoint, float> _respawnTimers = new Dictionary<MonsterSpawnPoint, float>();

        private void Start()
        {
            if (playerTransform == null)
            {
                GameObject player = GameObject.FindWithTag("Player");
                if (player != null) playerTransform = player.transform;
            }

            for (int i = 0; i < spawnPoints.Count; i++)
            {
                if (spawnPoints[i] != null && spawnPoints[i].spawnOnDungeonEnter)
                {
                    TrySpawnAtPoint(spawnPoints[i]);
                }
            }
        }

        private void Update()
        {
            for (int i = 0; i < spawnPoints.Count; i++)
            {
                MonsterSpawnPoint pt = spawnPoints[i];
                if (pt == null || pt.monsterData == null) continue;

                if (_activeByPoint.TryGetValue(pt, out MonsterController active) && active != null)
                {
                    if (active.StateMachine.IsDead && !pt.allowRespawn)
                    {
                        continue;
                    }

                    if (active.StateMachine.IsDead && pt.allowRespawn && !_respawnTimers.ContainsKey(pt))
                    {
                        _respawnTimers[pt] = pt.respawnDelaySeconds;
                        StartCoroutine(DespawnToPoolDelayed(active, pt.monsterData.monsterId));
                        _activeByPoint[pt] = null;
                    }
                    continue;
                }

                if (_respawnTimers.TryGetValue(pt, out float timer))
                {
                    timer -= Time.deltaTime;
                    if (timer <= 0f)
                    {
                        _respawnTimers.Remove(pt);
                        TrySpawnAtPoint(pt);
                    }
                    else
                    {
                        _respawnTimers[pt] = timer;
                    }
                }
            }
        }

        public MonsterController TrySpawnAtPoint(MonsterSpawnPoint point)
        {
            if (point == null || point.monsterData == null || point.monsterData.monsterPrefab == null) return null;
            if (MonsterManager.HasInstance && !MonsterManager.Instance.CanSpawnMoreMonsters) return null;
            if (CountActiveInList() >= maxMonstersPerArea) return null;
            if (playerTransform != null && Vector3.Distance(playerTransform.position, point.transform.position) > spawnActivationDistance * 2f)
            {
                return null;
            }

            if (!point.TryGetValidNavMeshPosition(out Vector3 validPos))
            {
                validPos = point.transform.position;
            }

            MonsterController instance = AcquireFromPool(point.monsterData);
            instance.gameObject.SetActive(true);
            instance.InitializeMonster(point.monsterData, validPos, point.patrolWaypoints, point.GetEncounterBounds(), point.roomId);
            _activeByPoint[point] = instance;

            if (spawnEffectPrefab != null)
            {
                Instantiate(spawnEffectPrefab, validPos + Vector3.up * 0.25f, Quaternion.identity);
            }

            return instance;
        }

        private MonsterController AcquireFromPool(MonsterData data)
        {
            if (_poolByArchetype.TryGetValue(data.monsterId, out Queue<MonsterController> queue) && queue.Count > 0)
            {
                return queue.Dequeue();
            }

            GameObject go = Instantiate(data.monsterPrefab);
            MonsterController ctrl = go.GetComponent<MonsterController>();
            if (ctrl == null) ctrl = go.AddComponent<MonsterController>();
            return ctrl;
        }

        private System.Collections.IEnumerator DespawnToPoolDelayed(MonsterController ctrl, string archetypeId)
        {
            yield return new WaitForSeconds(despawnDelayAfterDeath);
            if (ctrl == null) yield break;

            ctrl.gameObject.SetActive(false);
            if (!_poolByArchetype.TryGetValue(archetypeId, out Queue<MonsterController> queue))
            {
                queue = new Queue<MonsterController>();
                _poolByArchetype[archetypeId] = queue;
            }
            queue.Enqueue(ctrl);
        }

        private int CountActiveInList()
        {
            int count = 0;
            foreach (var kv in _activeByPoint)
            {
                if (kv.Value != null && kv.Value.gameObject.activeInHierarchy && !kv.Value.StateMachine.IsDead)
                {
                    count++;
                }
            }
            return count;
        }
    }
}
`,
  },

  // =========================================================================
  // AI
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/AI/MonsterDetection.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterDetection,
    summary: 'Player detector combining distance radius, Field-of-View cone dot product, line-of-sight check, and lose-target hysteresis.',
    content: `using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterDetection : MonoBehaviour
    {
        [SerializeField] private LayerMask occlusionMask = ~0;
        private MonsterAIData _aiData;
        private Bounds _encounterBounds;
        private Transform _cachedPlayer;
        private bool _hasTarget;

        public bool HasTarget => _hasTarget;

        public void Configure(MonsterAIData aiData, Bounds encounterBounds)
        {
            _aiData = aiData;
            _encounterBounds = encounterBounds;
            _hasTarget = false;
        }

        public Transform DetectTarget(Transform selfTransform)
        {
            if (_cachedPlayer == null)
            {
                GameObject go = GameObject.FindWithTag("Player");
                if (go != null) _cachedPlayer = go.transform;
            }
            if (_cachedPlayer == null) return null;

            if (_cachedPlayer.TryGetComponent(out DamageReceiver playerReceiver) && !playerReceiver.IsValidTarget)
            {
                _hasTarget = false;
                return null;
            }

            float detectRadius = _aiData != null ? _aiData.detectionRadius : 9f;
            float loseRadius = _aiData != null ? _aiData.loseTargetDistance : 16f;
            float fovDeg = _aiData != null ? _aiData.fieldOfViewDegrees : 135f;
            float sixthSense = _aiData != null ? _aiData.sixthSenseProximityRadius : 2.2f;

            Vector3 toPlayer = _cachedPlayer.position - selfTransform.position;
            toPlayer.y = 0f;
            float dist = toPlayer.magnitude;

            if (_hasTarget)
            {
                bool insideBounds = _encounterBounds.size.sqrMagnitude <= 1f || _encounterBounds.Contains(_cachedPlayer.position);
                if (dist > loseRadius || !insideBounds)
                {
                    _hasTarget = false;
                    return null;
                }
                return _cachedPlayer;
            }

            if (dist > detectRadius) return null;

            if (dist <= sixthSense || fovDeg >= 359f)
            {
                _hasTarget = true;
                return _cachedPlayer;
            }

            float dot = Vector3.Dot(selfTransform.forward, toPlayer.normalized);
            float minDot = Mathf.Cos((fovDeg * 0.5f) * Mathf.Deg2Rad);
            if (dot < minDot) return null;

            Vector3 eye = selfTransform.position + Vector3.up * 1.2f;
            Vector3 targetCenter = _cachedPlayer.position + Vector3.up * 1.1f;
            if (Physics.Linecast(eye, targetCenter, out RaycastHit hit, occlusionMask, QueryTriggerInteraction.Ignore))
            {
                if (hit.transform != _cachedPlayer) return null;
            }

            _hasTarget = true;
            return _cachedPlayer;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/AI/MonsterPatrolAI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterPatrolAI,
    summary: 'NavMeshAgent waypoint patrol controller with pause timers and optional randomized patrol route.',
    content: `using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterPatrolAI : MonoBehaviour
    {
        private Transform[] _waypoints;
        private MonsterAIData _aiData;
        private int _currentIndex;
        private float _waitTimer;

        public void Configure(Transform[] waypoints, MonsterAIData aiData)
        {
            _waypoints = waypoints;
            _aiData = aiData;
            _currentIndex = 0;
            _waitTimer = 0f;
        }

        public void TickPatrol(NavMeshAgent agent, float dt)
        {
            if (agent == null || !agent.enabled || _waypoints == null || _waypoints.Length == 0) return;

            agent.speed = _aiData != null ? _aiData.patrolSpeed : 2.1f;

            if (_waitTimer > 0f)
            {
                _waitTimer -= dt;
                agent.isStopped = true;
                return;
            }

            Transform wp = _waypoints[_currentIndex % _waypoints.Length];
            if (wp == null) return;

            agent.isStopped = false;
            if (!agent.hasPath || Vector3.Distance(agent.destination, wp.position) > 0.5f)
            {
                agent.SetDestination(wp.position);
            }

            if (!agent.pathPending && agent.remainingDistance <= 0.45f)
            {
                _waitTimer = _aiData != null ? _aiData.waypointWaitSeconds : 1.2f;
                if (_aiData != null && _aiData.useRandomPatrol && _waypoints.Length > 1)
                {
                    _currentIndex = Random.Range(0, _waypoints.Length);
                }
                else
                {
                    _currentIndex = (_currentIndex + 1) % _waypoints.Length;
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/AI/MonsterChaseAI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterChaseAI,
    summary: 'NavMesh chase & boundary-clamped return controller keeping monsters inside dungeon encounter zones.',
    content: `using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterChaseAI : MonoBehaviour
    {
        private MonsterAIData _aiData;
        private Vector3 _originPosition;
        private Bounds _encounterBounds;
        private float _lastPathUpdateTime;

        public void Configure(MonsterAIData aiData, Vector3 spawnOrigin, Bounds encounterBounds)
        {
            _aiData = aiData;
            _originPosition = spawnOrigin;
            _encounterBounds = encounterBounds;
            _lastPathUpdateTime = -10f;
        }

        public void ChaseTarget(Vector3 targetPosition, NavMeshAgent agent, float speedMultiplier = 1f)
        {
            if (agent == null || !agent.enabled) return;

            Vector3 clampedTarget = _encounterBounds.size.sqrMagnitude > 1f
                ? _encounterBounds.ClosestPoint(targetPosition)
                : targetPosition;

            agent.isStopped = false;
            agent.speed = (_aiData != null ? _aiData.chaseSpeed : 4.1f) * speedMultiplier;

            // Throttle SetDestination calls for Android CPU optimization
            if (Time.time - _lastPathUpdateTime >= 0.15f)
            {
                agent.SetDestination(clampedTarget);
                _lastPathUpdateTime = Time.time;
            }
        }

        public void ReturnToOrigin(NavMeshAgent agent)
        {
            if (agent == null || !agent.enabled) return;
            agent.isStopped = false;
            agent.speed = (_aiData != null ? _aiData.patrolSpeed : 2.1f) * 1.25f;
            agent.SetDestination(_originPosition);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/AI/MonsterAttackAI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterAttackAI,
    summary: 'Monster melee/ranged/heavy attack executor routing hits through Stage 6 DamageCalculator with Animation Event deduplication.',
    content: `using System;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterAttackAI : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterAnimationController animationController;
        [SerializeField] private AudioSource sfxSource;

        private MonsterAttackData _attackData;
        private MonsterStats _stats;
        private float _cooldownRemaining;
        private MonsterAttackPatternConfig _pendingPattern;
        private Transform _pendingTarget;
        private string _activeAttackEventId;

        public void Configure(MonsterAttackData attackData, MonsterStats stats)
        {
            _attackData = attackData;
            _stats = stats;
            _cooldownRemaining = 0.5f;
        }

        public void TickCooldown(float dt)
        {
            if (_cooldownRemaining > 0f) _cooldownRemaining = Mathf.Max(0f, _cooldownRemaining - dt);
        }

        public float GetEffectiveRange()
        {
            if (_attackData != null && _attackData.attackPatterns != null && _attackData.attackPatterns.Length > 0)
            {
                return _attackData.attackPatterns[0].rangeMeters;
            }
            return 2.4f;
        }

        public bool TryAttackTarget(Transform target)
        {
            if (target == null || _cooldownRemaining > 0f) return false;
            if (stateMachine != null && !stateMachine.TrySetState(MonsterAIState.Attacking, 0.7f)) return false;

            MonsterAttackPatternConfig pattern = SelectPattern();
            _pendingPattern = pattern;
            _pendingTarget = target;
            _activeAttackEventId = $"mon_atk_{GetInstanceID()}_{Time.frameCount}_{Guid.NewGuid():N}";
            _cooldownRemaining = Mathf.Max(0.35f, pattern.cooldownSeconds);

            animationController?.TriggerAttack(pattern.animatorTrigger);
            if (sfxSource != null && pattern.attackSfx != null)
            {
                sfxSource.PlayOneShot(pattern.attackSfx);
            }
            return true;
        }

        /// <summary>
        /// Invoked by Unity Animation Event at the exact impact frame to avoid multi-hit glitches.
        /// </summary>
        public void AnimEvent_ExecuteAttackHit()
        {
            if (stateMachine != null && stateMachine.IsDead) return;
            if (_pendingTarget == null) return;
            if (!_pendingTarget.TryGetComponent(out DamageReceiver receiver)) return;

            float dist = Vector3.Distance(transform.position, _pendingTarget.position);
            if (dist > _pendingPattern.rangeMeters + 0.75f) return;

            Vector3 dir = (_pendingTarget.position - transform.position);
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f) dir.Normalize();

            DamageRequest request = new DamageRequest
            {
                HitEventId = _activeAttackEventId,
                Attacker = gameObject,
                BaseDamage = 40f,
                PhysicalAttack = _stats != null ? _stats.AttackPower : 68f,
                MagicAttack = _stats != null ? _stats.AttackPower : 68f,
                DamageMultiplier = Mathf.Max(0.5f, _pendingPattern.damageMultiplier),
                UsesMagic = _pendingPattern.usesMagicDamage,
                CriticalRate = 8f,
                CriticalDamage = 145f,
                IsGuardBreak = _pendingPattern.causesGuardBreak,
                KnockbackForce = _pendingPattern.knockbackForce,
                HitDirection = dir,
                EffectType = _pendingPattern.usesMagicDamage ? CombatHitEffectType.MagicImpact : CombatHitEffectType.SwordSlash
            };

            DamageCalculator.ApplyDamageToReceiver(request, receiver);
        }

        private MonsterAttackPatternConfig SelectPattern()
        {
            if (_attackData != null && _attackData.attackPatterns != null && _attackData.attackPatterns.Length > 0)
            {
                int idx = UnityEngine.Random.Range(0, _attackData.attackPatterns.Length);
                return _attackData.attackPatterns[idx];
            }

            return new MonsterAttackPatternConfig
            {
                patternId = "default_melee",
                attackKind = MonsterAttackKind.BasicMelee,
                animatorTrigger = "Attack",
                rangeMeters = 2.4f,
                damageMultiplier = 1f,
                cooldownSeconds = 1.85f
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/AI/MonsterDefenseAI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_CORE_AI_GUIDS.MonsterDefenseAI,
    summary: 'Monster defense controller handling Block state, Damage Reduction, Stagger/Knockback resistance, and Shield breaks.',
    content: `using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterDefenseAI : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterAnimationController animationController;

        private MonsterStatsData _statsData;
        private float _blockTimer;

        public bool IsBlocking { get; private set; }
        public bool IsInvulnerable { get; private set; }
        public float BlockDamageReduction => _statsData != null ? _statsData.blockMitigation : 0.6f;
        public float StaggerResistance => _statsData != null ? _statsData.staggerResistance : 0.15f;
        public float KnockbackResistance => _statsData != null ? _statsData.knockbackResistance : 0.15f;

        public void Configure(MonsterStatsData statsData)
        {
            _statsData = statsData;
            IsBlocking = false;
            IsInvulnerable = false;
            _blockTimer = 0f;
        }

        public void TickDefense(float dt)
        {
            if (_blockTimer > 0f)
            {
                _blockTimer -= dt;
                if (_blockTimer <= 0f)
                {
                    SetBlocking(false);
                }
            }
        }

        public void TryRaiseGuard(float durationSeconds = 1.5f)
        {
            if (_statsData == null || !_statsData.canBlock) return;
            if (UnityEngine.Random.value > _statsData.blockTriggerChance) return;

            SetBlocking(true);
            _blockTimer = durationSeconds;
            stateMachine?.TrySetState(MonsterAIState.Defending, durationSeconds);
        }

        public void SetBlocking(bool blocking)
        {
            IsBlocking = blocking;
            animationController?.SetDefending(blocking);
        }

        public void SetInvulnerable(bool invulnerable)
        {
            IsInvulnerable = invulnerable;
        }

        public void HandleGuardBroken()
        {
            IsBlocking = false;
            _blockTimer = 0f;
            stateMachine?.TrySetState(MonsterAIState.Stunned, 0.9f, true);
            animationController?.TriggerStagger();
        }
    }
}
`,
  },
];
