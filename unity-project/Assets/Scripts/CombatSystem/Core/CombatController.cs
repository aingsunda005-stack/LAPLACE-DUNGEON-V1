using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Attacks;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.CombatSystem.Defense;
using Laplace.Game.CombatSystem.Skills;
using Laplace.Game.CombatSystem.Targeting;
using Laplace.Game.CombatSystem.Ultimate;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Core
{
    /// <summary>
    /// Attach to the Player RPG root alongside Stage 4 CharacterStats, HealthSystem, ManaSystem, and StaminaSystem.
    /// Routes all Android touch and keyboard/gamepad inputs through CombatStateManager.
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(CombatStateManager))]
    public sealed class CombatController : MonoBehaviour
    {
        [Header("Stage 4 Dependencies")]
        [SerializeField] private CharacterStats characterStats;
        [SerializeField] private HealthSystem healthSystem;
        [SerializeField] private ManaSystem manaSystem;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CharacterAnimationController animationController;

        [Header("Stage 6 Combat Modules")]
        [SerializeField] private CombatProfileData combatProfile;
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private BasicAttack basicAttack;
        [SerializeField] private HeavyAttack heavyAttack;
        [SerializeField] private ComboAttack comboAttack;
        [SerializeField] private DodgeController dodgeController;
        [SerializeField] private BlockController blockController;
        [SerializeField] private TargetLockManager targetLockManager;
        [SerializeField] private SkillAttackController skillAttackController;
        [SerializeField] private UltimateAttackController ultimateAttackController;

        [Header("Movement Input")]
        [SerializeField] private UnityEngine.CharacterController unityCharacterController;

        public CombatProfileData Profile => combatProfile;
        public CombatStateManager StateManager => stateManager;
        public CharacterStats Stats => characterStats;

        private Vector2 _moveInput;

        private void Awake()
        {
            if (stateManager == null) stateManager = GetComponent<CombatStateManager>();
            if (characterStats == null) characterStats = GetComponent<CharacterStats>();
            if (healthSystem == null) healthSystem = GetComponent<HealthSystem>();
            if (manaSystem == null) manaSystem = GetComponent<ManaSystem>();
            if (staminaSystem == null) staminaSystem = GetComponent<StaminaSystem>();
            if (animationController == null) animationController = GetComponent<CharacterAnimationController>();
            if (unityCharacterController == null) unityCharacterController = GetComponent<UnityEngine.CharacterController>();

            if (healthSystem != null)
            {
                healthSystem.OnDied += HandleDied;
            }

            if (combatProfile != null)
            {
                BindCombatProfile(combatProfile);
            }
        }

        private void Start()
        {
            if (CombatManager.HasInstance)
            {
                CombatManager.Instance.RegisterPlayerCombat(this);
            }
        }

        private void OnDestroy()
        {
            if (healthSystem != null)
            {
                healthSystem.OnDied -= HandleDied;
            }
        }

        public void BindCombatProfile(CombatProfileData profile)
        {
            combatProfile = profile;
            if (profile == null) return;

            stateManager.SetDodgeCancelEnabled(profile.allowDodgeAttackCancel);
            basicAttack?.Configure(profile);
            heavyAttack?.Configure(profile);
            comboAttack?.Configure(profile);
            dodgeController?.Configure(profile);
            blockController?.Configure(profile);
        }

        public void SetMoveInput(Vector2 input)
        {
            _moveInput = Vector2.ClampMagnitude(input, 1f);
            if (stateManager.IsDead) return;

            if (stateManager.CurrentState == CombatState.Idle && _moveInput.sqrMagnitude > 0.02f)
            {
                stateManager.TrySetState(CombatState.Moving);
            }
            else if (stateManager.CurrentState == CombatState.Moving && _moveInput.sqrMagnitude <= 0.02f)
            {
                stateManager.TrySetState(CombatState.Idle);
            }
        }

        private void Update()
        {
            if (stateManager.IsDead) return;

            if ((stateManager.CurrentState == CombatState.Idle || stateManager.CurrentState == CombatState.Moving) &&
                _moveInput.sqrMagnitude > 0.01f)
            {
                Vector3 moveDir = new Vector3(_moveInput.x, 0f, _moveInput.y).normalized;
                float speed = characterStats != null ? characterStats.MovementSpeed : 5.5f;
                if (unityCharacterController != null)
                {
                    unityCharacterController.SimpleMove(moveDir * speed);
                }

                if (targetLockManager != null && targetLockManager.HasTarget)
                {
                    targetLockManager.FaceLockedTarget(transform);
                }
                else
                {
                    Quaternion look = Quaternion.LookRotation(moveDir, Vector3.up);
                    transform.rotation = Quaternion.Slerp(transform.rotation, look, 14f * Time.deltaTime);
                }
            }
        }

        public void RequestBasicAttack()
        {
            if (stateManager.IsDead) return;
            if (targetLockManager != null && targetLockManager.HasTarget)
            {
                targetLockManager.FaceLockedTarget(transform);
            }

            if (comboAttack != null)
            {
                comboAttack.TriggerNextComboStep();
            }
            else
            {
                basicAttack?.ExecuteBasicAttack();
            }
        }

        public void RequestHeavyAttack(bool isChargingHeld = false)
        {
            if (stateManager.IsDead) return;
            heavyAttack?.TriggerHeavyAttack(isChargingHeld);
        }

        public void RequestDodge()
        {
            if (stateManager.IsDead) return;
            comboAttack?.ResetCombo();
            dodgeController?.TryDodge(_moveInput);
        }

        public void SetBlockHeld(bool held)
        {
            if (stateManager.IsDead) return;
            if (held)
            {
                comboAttack?.ResetCombo();
                blockController?.BeginBlock();
            }
            else
            {
                blockController?.EndBlock();
            }
        }

        public void ToggleTargetLock() => targetLockManager?.ToggleTargetLock();
        public void SwitchTarget() => targetLockManager?.SwitchTarget();

        public void RequestSkill(int slotIndex)
        {
            if (stateManager.IsDead) return;
            skillAttackController?.TryCastSkill(slotIndex);
        }

        public void RequestUltimate()
        {
            if (stateManager.IsDead) return;
            ultimateAttackController?.TryCastUltimate();
        }

        private void HandleDied()
        {
            comboAttack?.ResetCombo();
            blockController?.EndBlock();
            targetLockManager?.ClearTarget();
            stateManager.ForceSetState(CombatState.Dead);
            animationController?.TriggerDeath();
        }
    }
}
