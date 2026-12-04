using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Traps
{
    public enum DungeonTrapType
    {
        SpikeTrap,
        PressurePlate,
        FallingRock,
        DartTrap,
        FireTrap,
        PoisonGasTrap,
        MovingPlatform
    }

    public enum TrapLifecycleState
    {
        Armed,
        Telegraphing,
        Active,
        Cooldown
    }

    /// <summary>
    /// Modular dungeon hazard controller supporting timed cycles and trigger activation,
    /// firing TrapDamage onto Stage 4 player HealthSystem when active.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TrapController : MonoBehaviour
    {
        [Header("Trap Config")]
        [SerializeField] private string trapId = "trap_01";
        [SerializeField] private DungeonTrapType trapType = DungeonTrapType.SpikeTrap;
        [SerializeField] private bool cyclicInterval = true;
        [SerializeField] private float telegraphSeconds = 0.45f;
        [SerializeField] private float activeSeconds = 1.4f;
        [SerializeField] private float cooldownSeconds = 2.6f;

        [Header("Effects")]
        [SerializeField] private Animator trapAnimator;
        [SerializeField] private ParticleSystem trapVfx;
        [SerializeField] private TrapDamage trapDamage;
        [SerializeField] private Transform movingPlatformTarget;
        [SerializeField] private Vector3 platformEndOffset = new Vector3(4f, 0f, 0f);
        [SerializeField] private float platformSpeed = 1.8f;

        private float _stateTimer;
        private Vector3 _platformOrigin;

        public string TrapId => trapId;
        public DungeonTrapType TrapType => trapType;
        public TrapLifecycleState State { get; private set; } = TrapLifecycleState.Armed;

        public event Action<TrapController, TrapLifecycleState> OnTrapStateChanged;

        private void Awake()
        {
            if (trapDamage == null) trapDamage = GetComponent<TrapDamage>();
            if (movingPlatformTarget == null) movingPlatformTarget = transform;
            _platformOrigin = movingPlatformTarget.localPosition;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (trapType == DungeonTrapType.MovingPlatform)
            {
                float pingPong = Mathf.PingPong(Time.time * platformSpeed, 1f);
                movingPlatformTarget.localPosition = Vector3.Lerp(_platformOrigin, _platformOrigin + platformEndOffset, pingPong);
                return;
            }

            if (State == TrapLifecycleState.Armed)
            {
                if (cyclicInterval)
                {
                    _stateTimer += dt;
                    if (_stateTimer >= cooldownSeconds)
                    {
                        ArmAndTrigger();
                    }
                }
                return;
            }

            _stateTimer += dt;
            if (State == TrapLifecycleState.Telegraphing && _stateTimer >= telegraphSeconds)
            {
                EnterState(TrapLifecycleState.Active);
            }
            else if (State == TrapLifecycleState.Active && _stateTimer >= activeSeconds)
            {
                EnterState(TrapLifecycleState.Cooldown);
            }
            else if (State == TrapLifecycleState.Cooldown && _stateTimer >= cooldownSeconds)
            {
                EnterState(TrapLifecycleState.Armed);
            }
        }

        public void ArmAndTrigger()
        {
            if (State != TrapLifecycleState.Armed) return;
            EnterState(TrapLifecycleState.Telegraphing);
        }

        public void ApplyToVictim(Collider other)
        {
            if (State == TrapLifecycleState.Active || trapType == DungeonTrapType.PoisonGasTrap)
            {
                trapDamage?.ApplyTrapHit(other.gameObject, trapType);
            }
        }

        private void EnterState(TrapLifecycleState next)
        {
            State = next;
            _stateTimer = 0f;
            if (trapAnimator != null)
            {
                trapAnimator.SetBool("Active", next == TrapLifecycleState.Active);
            }
            if (trapVfx != null)
            {
                if (next == TrapLifecycleState.Active) trapVfx.Play();
                else if (next == TrapLifecycleState.Armed || next == TrapLifecycleState.Cooldown) trapVfx.Stop();
            }
            OnTrapStateChanged?.Invoke(this, next);
        }
    }
}
