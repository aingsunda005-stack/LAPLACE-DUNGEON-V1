using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Characters
{
    /// <summary>
    /// Controls 3D preview character turntable rotation and Animator Idle states
    /// (breathing, subtle body motion, head scan, weapon-holding idle, smooth transitions).
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterPreviewController : MonoBehaviour
    {
        [Header("Animator & Weapon Rig")]
        [SerializeField] private Animator characterAnimator;
        [SerializeField] private GameObject previewWeaponObject;

        [Header("Turntable Rotation")]
        [SerializeField] private float dragRotationSpeed = 0.38f;
        [SerializeField] private float rotationInertiaDamping = 7.5f;

        private static readonly int HasWeaponHash = Animator.StringToHash("HasWeapon");
        private static readonly int ShowcaseTriggerHash = Animator.StringToHash("ShowcaseIntro");

        private float _angularVelocity;
        private bool _rotationInputEnabled = true;
        private bool _isDragging;
        private bool _resettingToDefault;
        private Quaternion _initialLocalRotation;

        private void Awake()
        {
            if (characterAnimator == null)
            {
                characterAnimator = GetComponentInChildren<Animator>();
            }
            _initialLocalRotation = transform.localRotation;
        }

        private void Update()
        {
            HandleDragInput();
            ApplySmoothRotation(Time.deltaTime);
        }

        public void SetRotationInputEnabled(bool enabled)
        {
            _rotationInputEnabled = enabled;
            if (!enabled)
            {
                _isDragging = false;
                _angularVelocity = 0f;
            }
        }

        public void SetWeaponHoldingIdle(bool hasWeapon)
        {
            if (previewWeaponObject != null)
            {
                previewWeaponObject.SetActive(hasWeapon);
            }

            if (characterAnimator != null)
            {
                characterAnimator.SetBool(HasWeaponHash, hasWeapon);
                characterAnimator.CrossFadeInFixedTime(hasWeapon ? "WeaponHoldingIdle" : "BreathingIdle", 0.2f);
            }
        }

        public void PlayPreviewEntryTransition(bool hasWeapon)
        {
            SetWeaponHoldingIdle(hasWeapon);
            if (characterAnimator != null)
            {
                characterAnimator.SetTrigger(ShowcaseTriggerHash);
            }
        }

        public void ResetRotationSmoothly()
        {
            _angularVelocity = 0f;
            _resettingToDefault = true;
        }

        private void HandleDragInput()
        {
            if (!_rotationInputEnabled) return;

            if (Touchscreen.current != null && Touchscreen.current.primaryTouch.press.isPressed)
            {
                Vector2 delta = Touchscreen.current.primaryTouch.delta.ReadValue();
                _angularVelocity = -delta.x * dragRotationSpeed;
                _resettingToDefault = false;
                return;
            }

            if (Mouse.current != null)
            {
                if (Mouse.current.leftButton.wasPressedThisFrame) _isDragging = true;
                if (Mouse.current.leftButton.wasReleasedThisFrame) _isDragging = false;

                if (_isDragging)
                {
                    float dx = Mouse.current.delta.ReadValue().x;
                    _angularVelocity = -dx * dragRotationSpeed * 1.4f;
                    _resettingToDefault = false;
                }
            }
        }

        private void ApplySmoothRotation(float dt)
        {
            if (_resettingToDefault)
            {
                float alpha = 1f - Mathf.Exp(-rotationInertiaDamping * dt);
                transform.localRotation = Quaternion.Slerp(transform.localRotation, _initialLocalRotation, alpha);
                if (Quaternion.Angle(transform.localRotation, _initialLocalRotation) < 0.5f)
                {
                    transform.localRotation = _initialLocalRotation;
                    _resettingToDefault = false;
                }
                return;
            }

            if (Mathf.Abs(_angularVelocity) > 0.01f)
            {
                transform.Rotate(Vector3.up, _angularVelocity, Space.Self);
                _angularVelocity = Mathf.Lerp(_angularVelocity, 0f, 1f - Mathf.Exp(-rotationInertiaDamping * dt));
            }
        }
    }
}
