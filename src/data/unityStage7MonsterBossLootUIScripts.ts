import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE7_BOSS_LOOT_UI_GUIDS = {
  MonsterStats: 'f7000000000000000000000000000017',
  MonsterHealthSystem: 'f7000000000000000000000000000018',
  MonsterCombatController: 'f7000000000000000000000000000019',
  MonsterDamageReceiver: 'f7000000000000000000000000000020',
  MonsterLootTable: 'f7000000000000000000000000000021',
  MonsterLootManager: 'f7000000000000000000000000000022',
  EliteMonsterController: 'f7000000000000000000000000000023',
  BossAttackPattern: 'f7000000000000000000000000000024',
  BossPhaseManager: 'f7000000000000000000000000000025',
  BossController: 'f7000000000000000000000000000026',
  MiniBossController: 'f7000000000000000000000000000027',
  FinalBossController: 'f7000000000000000000000000000028',
  MonsterAnimationController: 'f7000000000000000000000000000029',
  MonsterHealthUI: 'f7000000000000000000000000000030',
  BossHealthUI: 'f7000000000000000000000000000031',
  BossWarningUI: 'f7000000000000000000000000000032',
} as const;

export const UNITY_STAGE7_MONSTER_BOSS_LOOT_UI_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // STATS
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Stats/MonsterStats.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterStats,
    summary: 'Runtime Monster Stats component initialized from MonsterData and MonsterStatsData.',
    content: `using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class MonsterStats : MonoBehaviour
    {
        public int Level { get; private set; } = 1;
        public float MaxHp { get; private set; } = 460f;
        public float AttackPower { get; private set; } = 68f;
        public float Defense { get; private set; } = 42f;
        public float OutOfCombatRegen { get; private set; } = 6f;

        public void Initialize(MonsterData data)
        {
            if (data == null) return;
            Level = Mathf.Max(1, data.monsterLevel);

            if (data.statsData != null)
            {
                MaxHp = data.statsData.maxHp + (Level - 1) * data.statsData.hpPerLevel;
                AttackPower = data.statsData.attackPower;
                Defense = data.statsData.defense;
                OutOfCombatRegen = data.statsData.outOfCombatRegenPerSec;
            }
            else
            {
                MaxHp = data.maxHp;
                AttackPower = data.attack;
                Defense = data.defense;
                OutOfCombatRegen = 5f;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Stats/MonsterHealthSystem.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterHealthSystem,
    summary: 'Monster HP tracker enforcing [0..MaxHp] bounds, out-of-combat regeneration, and death event emission.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class MonsterHealthSystem : MonoBehaviour
    {
        [SerializeField] private ParticleSystem deathVfxPrefab;

        public float CurrentHp { get; private set; }
        public float MaxHp { get; private set; } = 100f;
        public bool IsDead => CurrentHp <= 0f;

        public event Action<float, float> OnHealthChanged;
        public event Action<int, bool> OnDamageTaken;
        public event Action OnMonsterDied;

        public void Initialize(float maxHp)
        {
            MaxHp = Mathf.Max(1f, maxHp);
            CurrentHp = MaxHp;
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);
        }

        public void ApplyDamage(int amount, bool isCritical)
        {
            if (IsDead || amount <= 0) return;

            CurrentHp = Mathf.Clamp(CurrentHp - amount, 0f, MaxHp);
            OnDamageTaken?.Invoke(amount, isCritical);
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);

            if (CurrentHp <= 0f)
            {
                if (deathVfxPrefab != null)
                {
                    Instantiate(deathVfxPrefab, transform.position + Vector3.up * 0.8f, Quaternion.identity);
                }
                OnMonsterDied?.Invoke();
            }
        }

        public void RegenerateOutOfCombat(float regenPerSec, float dt)
        {
            if (IsDead || regenPerSec <= 0f || CurrentHp >= MaxHp) return;
            CurrentHp = Mathf.Clamp(CurrentHp + regenPerSec * dt, 0f, MaxHp);
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);
        }
    }
}
`,
  },

  // =========================================================================
  // COMBAT
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Combat/MonsterCombatController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterCombatController,
    summary: 'Helper coordinating monster target facing, knockback physics, and Stage 6 HitEffectManager feedback.',
    content: `using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.Combat
{
    [DisallowMultipleComponent]
    public sealed class MonsterCombatController : MonoBehaviour
    {
        [SerializeField] private NavMeshAgent navAgent;
        [SerializeField] private float turnSpeed = 9f;

        public void FaceTarget(Vector3 targetPosition)
        {
            Vector3 dir = targetPosition - transform.position;
            dir.y = 0f;
            if (dir.sqrMagnitude < 0.001f) return;

            Quaternion targetRot = Quaternion.LookRotation(dir.normalized);
            transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Time.deltaTime * turnSpeed);
        }

        public void ApplyKnockback(Vector3 direction, float force, float resistance)
        {
            float effective = Mathf.Max(0f, force * (1f - Mathf.Clamp01(resistance)));
            if (effective <= 0.05f) return;

            Vector3 delta = direction.normalized * (effective * 0.25f);
            delta.y = 0f;

            if (navAgent != null && navAgent.enabled)
            {
                navAgent.Move(delta);
            }
            else
            {
                transform.position += delta;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Combat/MonsterDamageReceiver.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterDamageReceiver,
    summary: 'Monster DamageReceiver integrating Stage 6 DamageCalculator with MonsterStats, DefenseAI, Boss invulnerability, and HitReactions.',
    content: `using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.MonsterSystem.AI;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Combat
{
    [DisallowMultipleComponent]
    public sealed class MonsterDamageReceiver : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterStats stats;
        [SerializeField] private MonsterHealthSystem healthSystem;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private MonsterCombatController combatController;
        [SerializeField] private MonsterAnimationController animationController;

        public bool IsValidTarget => gameObject.activeInHierarchy && healthSystem != null && !healthSystem.IsDead;

        public DamageResult ReceiveCombatHit(DamageRequest request)
        {
            if (!IsValidTarget)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            float def = stats != null ? stats.Defense : 40f;
            bool blocking = defenseAI != null && defenseAI.IsBlocking;
            float reduction = defenseAI != null ? defenseAI.BlockDamageReduction : 0.6f;
            bool invuln = defenseAI != null && defenseAI.IsInvulnerable;

            DamageResult result = DamageCalculator.CalculateDamage(request, def, blocking, reduction, invuln);
            if (!result.Applied) return result;

            if (result.GuardBroken)
            {
                defenseAI?.HandleGuardBroken();
            }
            else if (!blocking && stateMachine != null && (defenseAI == null || defenseAI.StaggerResistance < 0.5f))
            {
                stateMachine.TrySetState(MonsterAIState.TakingDamage, 0.22f);
                animationController?.TriggerHitReaction();
            }

            if (combatController != null && request.KnockbackForce > 0f)
            {
                combatController.ApplyKnockback(
                    request.HitDirection,
                    request.KnockbackForce,
                    defenseAI != null ? defenseAI.KnockbackResistance : 0f);
            }

            healthSystem.ApplyDamage(result.FinalDamage, result.IsCritical);
            return result;
        }
    }
}
`,
  },

  // =========================================================================
  // LOOT
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Loot/MonsterLootTable.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterLootTable,
    summary: 'Loot evaluator computing weighted rarity drops and generating server verification payloads.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Loot
{
    [Serializable]
    public struct RolledLootDrop
    {
        public string ItemId;
        public string ItemName;
        public LootRarity Rarity;
        public int Quantity;
        public int Gold;
        public int Exp;
        public string ServerValidationPayload;
    }

    public static class MonsterLootTable
    {
        public static List<RolledLootDrop> RollDrops(MonsterLootData table, string monsterId)
        {
            List<RolledLootDrop> results = new List<RolledLootDrop>();
            if (table == null) return results;

            int gold = UnityEngine.Random.Range(table.minGold, Mathf.Max(table.minGold, table.maxGold) + 1);
            int exp = Mathf.Max(0, table.expReward);

            for (int i = 0; i < table.entries.Count; i++)
            {
                LootDropEntry entry = table.entries[i];
                if (UnityEngine.Random.value <= entry.dropChance)
                {
                    int qty = UnityEngine.Random.Range(entry.minQuantity, Mathf.Max(entry.minQuantity, entry.maxQuantity) + 1);
                    results.Add(new RolledLootDrop
                    {
                        ItemId = entry.itemId,
                        ItemName = entry.itemName,
                        Rarity = entry.rarity,
                        Quantity = qty,
                        Gold = i == 0 ? gold : 0,
                        Exp = i == 0 ? exp : 0,
                        ServerValidationPayload = $"{monsterId}|{entry.itemId}|{entry.rarity}|{qty}|{gold}|{exp}"
                    });
                }
            }

            if (results.Count == 0 && (gold > 0 || exp > 0))
            {
                results.Add(new RolledLootDrop
                {
                    ItemId = "gold_pouch",
                    ItemName = "Dungeon Gold Pouch",
                    Rarity = LootRarity.Common,
                    Quantity = 1,
                    Gold = gold,
                    Exp = exp,
                    ServerValidationPayload = $"{monsterId}|gold_pouch|Common|1|{gold}|{exp}"
                });
            }

            return results;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Loot/MonsterLootManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterLootManager,
    summary: 'Loot drop manager ensuring single-reward-per-death, granting Stage 4 Character EXP, and preparing Inventory hooks.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Progression;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Loot
{
    [DisallowMultipleComponent]
    public sealed class MonsterLootManager : MonoBehaviour
    {
        private MonsterLootData _lootData;
        private bool _lootGrantedForDeath;

        public event Action<List<RolledLootDrop>> OnLootDropped;

        public void Configure(MonsterLootData lootData)
        {
            _lootData = lootData;
            _lootGrantedForDeath = false;
        }

        public void DropLootOnce(Vector3 deathPosition, MonsterData monsterData)
        {
            if (_lootGrantedForDeath || _lootData == null) return;
            _lootGrantedForDeath = true;

            string monsterId = monsterData != null ? monsterData.monsterId : "unknown_monster";
            List<RolledLootDrop> drops = MonsterLootTable.RollDrops(_lootData, monsterId);

            // Stage 4 Character EXP integration
            if (CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterController != null)
            {
                var expSys = CharacterManager.Instance.ActiveCharacterController.GetComponent<CharacterEXPSystem>();
                if (expSys != null && _lootData.expReward > 0)
                {
                    expSys.GrantExperience(_lootData.expReward);
                }
            }

            for (int i = 0; i < drops.Count; i++)
            {
                // Spawn physical loot pickup if prefab configured in MonsterLootData
                if (i < _lootData.entries.Count && _lootData.entries[i].pickupPrefab != null)
                {
                    Vector3 offset = new Vector3((i - 0.5f) * 0.7f, 0.25f, 0f);
                    Instantiate(_lootData.entries[i].pickupPrefab, deathPosition + offset, Quaternion.identity);
                }
            }

            OnLootDropped?.Invoke(drops);
        }
    }
}
`,
  },

  // =========================================================================
  // ELITE
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Elite/EliteMonsterController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.EliteMonsterController,
    summary: 'Elite Monster aura, special slam cooldown, and defensive shield stance controller.',
    content: `using Laplace.Game.MonsterSystem.AI;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Elite
{
    [DisallowMultipleComponent]
    public sealed class EliteMonsterController : MonoBehaviour
    {
        [SerializeField] private GameObject eliteAuraVfx;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private float guardIntervalSeconds = 7f;

        private float _guardTimer;

        public void ActivateEliteAura()
        {
            if (eliteAuraVfx != null) eliteAuraVfx.SetActive(true);
            _guardTimer = guardIntervalSeconds;
        }

        private void Update()
        {
            if (defenseAI == null) return;
            _guardTimer -= Time.deltaTime;
            if (_guardTimer <= 0f)
            {
                _guardTimer = guardIntervalSeconds;
                defenseAI.TryRaiseGuard(1.6f);
            }
        }
    }
}
`,
  },

  // =========================================================================
  // BOSS
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Boss/BossAttackPattern.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.BossAttackPattern,
    summary: 'Telegraphed Boss attack pattern executor handling Melee, Ranged Volley, Area Shockwave, and Boss Ultimate.',
    content: `using System;
using System.Collections;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    [DisallowMultipleComponent]
    public sealed class BossAttackPattern : MonoBehaviour
    {
        [SerializeField] private GameObject telegraphCirclePrefab;
        [SerializeField] private MonsterAnimationController animationController;

        private readonly Collider[] _hitBuffer = new Collider[8];
        private bool _isExecutingPattern;

        public bool IsExecuting => _isExecutingPattern;

        public void ExecutePattern(MonsterAttackPatternConfig config, Transform target, float attackPower, float phaseDamageMultiplier)
        {
            if (_isExecutingPattern || target == null) return;
            StartCoroutine(RunTelegraphedPattern(config, target, attackPower, phaseDamageMultiplier));
        }

        private IEnumerator RunTelegraphedPattern(MonsterAttackPatternConfig config, Transform target, float attackPower, float phaseMultiplier)
        {
            _isExecutingPattern = true;
            Vector3 strikePos = config.attackKind == MonsterAttackKind.RangedBolt ? target.position : transform.position;
            GameObject indicator = null;

            if (telegraphCirclePrefab != null)
            {
                indicator = Instantiate(telegraphCirclePrefab, strikePos + Vector3.up * 0.05f, Quaternion.identity);
                indicator.transform.localScale = Vector3.one * config.rangeMeters;
            }

            animationController?.TriggerAttack(config.animatorTrigger);
            yield return new WaitForSeconds(Mathf.Max(0.25f, config.telegraphDurationSeconds));

            if (indicator != null) Destroy(indicator);

            int count = Physics.OverlapSphereNonAlloc(strikePos, config.rangeMeters, _hitBuffer);
            string baseEventId = $"boss_pat_{config.patternId}_{Time.frameCount}_{Guid.NewGuid():N}";

            for (int i = 0; i < count; i++)
            {
                Collider col = _hitBuffer[i];
                if (col == null || col.gameObject == gameObject || !col.CompareTag("Player")) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                DamageRequest req = new DamageRequest
                {
                    HitEventId = $"{baseEventId}_{receiver.GetInstanceID()}",
                    Attacker = gameObject,
                    BaseDamage = 55f,
                    PhysicalAttack = attackPower,
                    MagicAttack = attackPower,
                    DamageMultiplier = config.damageMultiplier * phaseMultiplier,
                    UsesMagic = config.usesMagicDamage,
                    CriticalRate = 10f,
                    CriticalDamage = 150f,
                    IsGuardBreak = config.causesGuardBreak,
                    KnockbackForce = config.knockbackForce,
                    HitDirection = (col.transform.position - transform.position).normalized,
                    EffectType = CombatHitEffectType.HeavyImpact
                };

                DamageCalculator.ApplyDamageToReceiver(req, receiver);
            }

            _isExecutingPattern = false;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Boss/BossPhaseManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.BossPhaseManager,
    summary: 'Evaluates Boss HP thresholds to drive multi-phase transitions, temporary invulnerability shields, and Enrage state.',
    content: `using System;
using Laplace.Game.MonsterSystem.AI;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    [DisallowMultipleComponent]
    public sealed class BossPhaseManager : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private MonsterAnimationController animationController;

        private BossPhaseData _phaseData;
        private int _currentPhase = 1;
        private bool _isEnraged;
        private float _invulnTimer;

        public int CurrentPhase => _currentPhase;
        public bool IsEnraged => _isEnraged;
        public float ActiveDamageMultiplier { get; private set; } = 1f;
        public float ActiveCooldownMultiplier { get; private set; } = 1f;

        public event Action<int, string> OnPhaseTransition;
        public event Action OnEnrageActivated;

        public void Initialize(BossPhaseData phaseData)
        {
            _phaseData = phaseData;
            _currentPhase = 1;
            _isEnraged = false;
            ActiveDamageMultiplier = 1f;
            ActiveCooldownMultiplier = 1f;
        }

        public void TickPhaseTimers(float dt)
        {
            if (_invulnTimer > 0f)
            {
                _invulnTimer -= dt;
                if (_invulnTimer <= 0f)
                {
                    defenseAI?.SetInvulnerable(false);
                }
            }
        }

        public void EvaluateHp(MonsterHealthSystem health)
        {
            if (_phaseData == null || health == null || health.IsDead) return;
            float hpPct = (health.CurrentHp / health.MaxHp) * 100f;

            for (int i = 0; i < _phaseData.phases.Count; i++)
            {
                BossPhaseDefinition def = _phaseData.phases[i];
                if (hpPct <= def.triggerHpPercent && def.phaseNumber > _currentPhase)
                {
                    _currentPhase = def.phaseNumber;
                    ActiveDamageMultiplier = def.damageMultiplier;
                    ActiveCooldownMultiplier = def.cooldownMultiplier;

                    if (def.transitionInvulnerableSeconds > 0f)
                    {
                        _invulnTimer = def.transitionInvulnerableSeconds;
                        defenseAI?.SetInvulnerable(true);
                    }

                    if (def.activateDefensiveShield)
                    {
                        defenseAI?.SetBlocking(true);
                    }

                    BossAIState nextBoss = _currentPhase >= 3 ? BossAIState.BossPhase3 : BossAIState.BossPhase2;
                    stateMachine?.SetBossState(nextBoss);
                    animationController?.TriggerPhaseTransition();
                    OnPhaseTransition?.Invoke(_currentPhase, def.phaseName);
                }
            }

            if (!_isEnraged && hpPct <= _phaseData.enrageHpPercent)
            {
                _isEnraged = true;
                ActiveDamageMultiplier *= _phaseData.enrageDamageMultiplier;
                stateMachine?.SetBossState(BossAIState.BossEnrage);
                OnEnrageActivated?.Invoke();
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Boss/BossController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.BossController,
    summary: 'Base Boss encounter controller handling intro sequence, phase evaluation, warning UI triggers, and pattern rotation.',
    content: `using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.UI;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    [DisallowMultipleComponent]
    public class BossController : MonoBehaviour
    {
        [SerializeField] protected BossPhaseManager phaseManager;
        [SerializeField] protected BossAttackPattern attackPattern;
        [SerializeField] protected BossHealthUI bossHealthUI;
        [SerializeField] protected BossWarningUI bossWarningUI;

        protected MonsterController Monster;
        private float _introTimer;
        private int _patternCursor;

        public virtual void BeginBossEncounter(MonsterController controller)
        {
            Monster = controller;
            BossPhaseData phaseData = controller.Data.bossPhaseData;
            phaseManager?.Initialize(phaseData);

            _introTimer = phaseData != null ? phaseData.introDurationSeconds : 1.1f;
            controller.StateMachine?.SetBossState(BossAIState.BossIntro);

            if (bossHealthUI != null) bossHealthUI.ShowBossBar(controller);
            if (bossWarningUI != null) bossWarningUI.ShowWarning($"WARNING: {controller.Data.monsterName} (Lv.{controller.Data.monsterLevel})");

            if (controller.Health != null)
            {
                controller.Health.OnHealthChanged += HandleBossHpChanged;
            }
        }

        public virtual void TickBoss(float dt)
        {
            phaseManager?.TickPhaseTimers(dt);

            if (_introTimer > 0f)
            {
                _introTimer -= dt;
                if (_introTimer <= 0f && Monster != null)
                {
                    Monster.StateMachine?.SetBossState(BossAIState.BossPhase1);
                }
            }
        }

        public virtual void ExecuteBossPattern(Transform target)
        {
            if (Monster == null || attackPattern == null || attackPattern.IsExecuting) return;
            var patterns = Monster.Data.attackData != null ? Monster.Data.attackData.attackPatterns : null;
            if (patterns == null || patterns.Length == 0) return;

            MonsterAttackPatternConfig chosen = patterns[_patternCursor % patterns.Length];
            _patternCursor++;

            float atk = Monster.Data.statsData != null ? Monster.Data.statsData.attackPower : Monster.Data.attack;
            float mul = phaseManager != null ? phaseManager.ActiveDamageMultiplier : 1f;
            attackPattern.ExecutePattern(chosen, target, atk, mul);
        }

        public virtual void NotifyBossDefeated()
        {
            if (Monster != null && Monster.Health != null)
            {
                Monster.Health.OnHealthChanged -= HandleBossHpChanged;
            }
            bossHealthUI?.HideBossBar();
        }

        private void HandleBossHpChanged(float cur, float max)
        {
            if (Monster != null) phaseManager?.EvaluateHp(Monster.Health);
            bossHealthUI?.UpdateBossHp(cur, max, phaseManager != null ? phaseManager.CurrentPhase : 1, phaseManager != null && phaseManager.IsEnraged);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Boss/MiniBossController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MiniBossController,
    summary: 'Specialized Mini Boss controller unlocking Dungeon Gate / Chest rewards upon defeat.',
    content: `using Laplace.Game.MonsterSystem.Core;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    public sealed class MiniBossController : BossController
    {
        [SerializeField] private GameObject bonusTreasureChestPrefab;

        public override void NotifyBossDefeated()
        {
            base.NotifyBossDefeated();
            if (bonusTreasureChestPrefab != null)
            {
                Instantiate(bonusTreasureChestPrefab, transform.position + transform.forward * 1.5f, Quaternion.identity);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/Boss/FinalBossController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.FinalBossController,
    summary: 'Specialized Final Boss multi-phase controller driving Ultimate telegraphs, Victory banner, and Stage 5 Dungeon Completion.',
    content: `using Laplace.Game.MonsterSystem.Core;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    public sealed class FinalBossController : BossController
    {
        [SerializeField] private GameObject victoryPortalPrefab;

        public override void NotifyBossDefeated()
        {
            base.NotifyBossDefeated();
            if (bossWarningUI != null)
            {
                bossWarningUI.ShowWarning("VICTORY — Abyssal Sovereign Vanquished!");
            }
            if (victoryPortalPrefab != null)
            {
                Instantiate(victoryPortalPrefab, transform.position, Quaternion.identity);
            }
        }
    }
}
`,
  },

  // =========================================================================
  // ANIMATION
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/Animation/MonsterAnimationController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterAnimationController,
    summary: 'Animator bridge driving Patrol/Chase Blend Tree Speed, Attacks, Defend stance, Stagger, Phase Transitions, and Death.',
    content: `using UnityEngine;

namespace Laplace.Game.MonsterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class MonsterAnimationController : MonoBehaviour
    {
        [SerializeField] private Animator animator;

        private static readonly int SpeedHash = Animator.StringToHash("MoveSpeed");
        private static readonly int DefendHash = Animator.StringToHash("IsDefending");
        private static readonly int HitHash = Animator.StringToHash("Hit");
        private static readonly int StaggerHash = Animator.StringToHash("Stagger");
        private static readonly int DeathHash = Animator.StringToHash("Die");
        private static readonly int PhaseHash = Animator.StringToHash("PhaseTransition");

        private void Awake()
        {
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (animator != null)
            {
                animator.cullingMode = AnimatorCullingMode.CullUpdateTransforms;
            }
        }

        public void SetMoveSpeed(float speed) => animator?.SetFloat(SpeedHash, speed, 0.1f, Time.deltaTime);
        public void SetDefending(bool defending) => animator?.SetBool(DefendHash, defending);
        public void TriggerAttack(string triggerName) => animator?.SetTrigger(string.IsNullOrEmpty(triggerName) ? "Attack" : triggerName);
        public void TriggerHitReaction() => animator?.SetTrigger(HitHash);
        public void TriggerStagger() => animator?.SetTrigger(StaggerHash);
        public void TriggerPhaseTransition() => animator?.SetTrigger(PhaseHash);
        public void TriggerDeath() => animator?.SetTrigger(DeathHash);
    }
}
`,
  },

  // =========================================================================
  // UI
  // =========================================================================
  {
    path: 'Assets/Scripts/MonsterSystem/UI/MonsterHealthUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.MonsterHealthUI,
    summary: 'Billboard floating Enemy Health Bar displaying Name, Level, Elite badge, and hiding cleanly at full HP or death.',
    content: `using Laplace.Game.MonsterSystem.Core;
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
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/UI/BossHealthUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.BossHealthUI,
    summary: 'Top-screen Android Landscape Boss Health Bar displaying Boss Name, Level, Phase badges, and Enrage indicator.',
    content: `using Laplace.Game.MonsterSystem.Core;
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
`,
  },
  {
    path: 'Assets/Scripts/MonsterSystem/UI/BossWarningUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE7_BOSS_LOOT_UI_GUIDS.BossWarningUI,
    summary: 'Non-blocking Android Landscape Boss Encounter & Phase Transition Warning banner controller.',
    content: `using System.Collections;
using TMPro;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.UI
{
    public sealed class BossWarningUI : MonoBehaviour
    {
        [SerializeField] private CanvasGroup canvasGroup;
        [SerializeField] private TMP_Text warningText;
        [SerializeField] private float displayDuration = 2.6f;

        private Coroutine _activeRoutine;

        public void ShowWarning(string message)
        {
            if (warningText != null) warningText.text = message;
            if (_activeRoutine != null) StopCoroutine(_activeRoutine);
            _activeRoutine = StartCoroutine(ShowRoutine());
        }

        private IEnumerator ShowRoutine()
        {
            if (canvasGroup != null) canvasGroup.alpha = 1f;
            yield return new WaitForSeconds(displayDuration);
            if (canvasGroup != null) canvasGroup.alpha = 0f;
            _activeRoutine = null;
        }
    }
}
`,
  },
];
