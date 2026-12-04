using Laplace.Game.MonsterSystem.AI;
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
