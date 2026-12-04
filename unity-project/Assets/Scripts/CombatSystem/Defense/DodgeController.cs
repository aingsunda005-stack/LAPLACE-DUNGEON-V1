using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Cooldown;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Defense
{
    [DisallowMultipleComponent]
    public sealed class DodgeController : MonoBehaviour
    {
        public const string CooldownKey = "Dodge";

        [Header("Dependencies")]
        [SerializeField] private CombatStateManager stateManager;
        [SerializeField] private StaminaSystem staminaSystem;
        [SerializeField] private CooldownManager cooldownManager;
        [SerializeField] private UnityEngine.CharacterController characterController;
        [SerializeField] private Animator animator;
        [SerializeField] private CombatProfileData profile;

        [Header("Collision Safety")]
        [SerializeField] private LayerMask solidObstacleMask = ~0;
        [SerializeField] private float capsuleProbeRadius = 0.42f;

        public bool IsInvulnerable { get; private set; }

        private Vector3 _dodgeDirection;
        private float _dodgeRemaining;
        private float _iframeRemaining;
        private float _dodgeSpeed;

        public void Configure(CombatProfileData newProfile) => profile = newProfile;

        public bool TryDodge(Vector2 moveInput)
        {
            if (profile == null || stateManager == null) return false;
            if (cooldownManager != null && cooldownManager.IsOnCooldown(CooldownKey)) return false;
            if (staminaSystem != null && !staminaSystem.TryConsumeStamina(profile.dodgeStaminaCost)) return false;
            if (!stateManager.TrySetState(CombatState.Dodging)) return false;

            _dodgeDirection = moveInput.sqrMagnitude > 0.04f
                ? new Vector3(moveInput.x, 0f, moveInput.y).normalized
                : transform.forward;

            transform.rotation = Quaternion.LookRotation(_dodgeDirection, Vector3.up);
            _dodgeRemaining = Mathf.Max(0.12f, profile.dodgeDuration);
            _iframeRemaining = Mathf.Clamp(profile.dodgeInvulnerableSeconds, 0f, _dodgeRemaining);
            _dodgeSpeed = profile.dodgeDistance / _dodgeRemaining;
            IsInvulnerable = _iframeRemaining > 0f;

            cooldownManager?.StartCooldown(CooldownKey, profile.dodgeCooldownSeconds);
            animator?.SetTrigger("Dodge");
            return true;
        }

        private void Update()
        {
            if (stateManager.CurrentState != CombatState.Dodging)
            {
                IsInvulnerable = false;
                return;
            }

            float dt = Time.deltaTime;
            _dodgeRemaining -= dt;
            if (_iframeRemaining > 0f)
            {
                _iframeRemaining -= dt;
                IsInvulnerable = _iframeRemaining > 0f;
            }

            float stepDistance = _dodgeSpeed * dt;
            Vector3 origin = transform.position + Vector3.up * 0.9f;
            if (!Physics.SphereCast(origin, capsuleProbeRadius, _dodgeDirection, out _, stepDistance + 0.12f, solidObstacleMask, QueryTriggerInteraction.Ignore))
            {
                if (characterController != null)
                {
                    characterController.Move(_dodgeDirection * stepDistance);
                }
                else
                {
                    transform.position += _dodgeDirection * stepDistance;
                }
            }

            if (_dodgeRemaining <= 0f)
            {
                IsInvulnerable = false;
                stateManager.TrySetState(CombatState.Idle);
            }
        }
    }
}
