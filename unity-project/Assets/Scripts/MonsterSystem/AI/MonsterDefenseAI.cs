using Laplace.Game.MonsterSystem.Animation;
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
