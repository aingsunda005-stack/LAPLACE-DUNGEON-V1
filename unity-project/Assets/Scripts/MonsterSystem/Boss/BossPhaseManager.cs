using System;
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
