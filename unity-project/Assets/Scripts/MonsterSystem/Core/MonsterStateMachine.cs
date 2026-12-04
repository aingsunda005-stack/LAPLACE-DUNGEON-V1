using System;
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
