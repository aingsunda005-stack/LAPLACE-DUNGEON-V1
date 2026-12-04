using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Third-person character showcase camera with exponential damping, zoom,
    /// and SphereCast collision prevention so the camera never clips into lobby geometry.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterCamera : MonoBehaviour
    {
        [Header("Target & Collision")]
        [SerializeField] private Transform focusAnchor;
        [SerializeField] private LayerMask environmentCollisionMask = 1;
        [SerializeField, Range(0.1f, 0.5f)] private float collisionProbeRadius = 0.22f;
        [SerializeField] private float minimumHeightAboveFloor = 0.45f;

        [Header("Zoom & Pitch Limits")]
        [SerializeField] private float minZoomDistance = 2.0f;
        [SerializeField] private float maxZoomDistance = 6.2f;
        [SerializeField] private float minPitchDegrees = -4f;
        [SerializeField] private float maxPitchDegrees = 28f;

        [Header("Damping & Sensitivity")]
        [SerializeField] private float positionDamping = 9f;
        [SerializeField] private float sensitivityMultiplier = 1.0f;
        [SerializeField] private float subtleCinematicDriftAmplitude = 0.045f;

        private Vector3 _targetOffset = new Vector3(0f, 1.25f, 0f);
        private float _desiredDistance = 3.9f;
        private float _currentDistance = 3.9f;
        private float _desiredYaw = 10f;
        private float _currentYaw = 10f;
        private float _desiredPitch = 9f;
        private float _currentPitch = 9f;

        private void LateUpdate()
        {
            HandleZoomInput();
            UpdateCameraTransform(Time.deltaTime);
        }

        public void SetSensitivity(float sensitivity)
        {
            sensitivityMultiplier = Mathf.Clamp(sensitivity, 0.25f, 3f);
        }

        public void AdjustZoom(float delta)
        {
            _desiredDistance = Mathf.Clamp(_desiredDistance - delta * sensitivityMultiplier, minZoomDistance, maxZoomDistance);
        }

        public void ApplyPreset(Vector3 offset, float distance, float pitchDeg, float yawDeg, bool immediate)
        {
            _targetOffset = offset;
            _desiredDistance = Mathf.Clamp(distance, minZoomDistance, maxZoomDistance);
            _desiredPitch = Mathf.Clamp(pitchDeg, minPitchDegrees, maxPitchDegrees);
            _desiredYaw = yawDeg;

            if (immediate)
            {
                _currentDistance = _desiredDistance;
                _currentPitch = _desiredPitch;
                _currentYaw = _desiredYaw;
                UpdateCameraTransform(1f);
            }
        }

        private void HandleZoomInput()
        {
            if (Mouse.current != null)
            {
                float scroll = Mouse.current.scroll.ReadValue().y;
                if (Mathf.Abs(scroll) > 0.01f)
                {
                    AdjustZoom(scroll * 0.004f);
                }
            }
        }

        private void UpdateCameraTransform(float dt)
        {
            float dampAlpha = 1f - Mathf.Exp(-positionDamping * Mathf.Max(0.001f, dt));
            _currentDistance = Mathf.Lerp(_currentDistance, _desiredDistance, dampAlpha);
            _currentYaw = Mathf.Lerp(_currentYaw, _desiredYaw, dampAlpha);
            _currentPitch = Mathf.Lerp(_currentPitch, _desiredPitch, dampAlpha);

            Vector3 anchor = (focusAnchor != null ? focusAnchor.position : Vector3.zero) + _targetOffset;
            float cinematicBob = Mathf.Sin(Time.time * 0.7f) * subtleCinematicDriftAmplitude;
            anchor.y += cinematicBob;

            Quaternion orbitRot = Quaternion.Euler(_currentPitch, _currentYaw, 0f);
            Vector3 desiredCamPos = anchor - (orbitRot * Vector3.forward) * _currentDistance;

            // Environment anti-clipping pull-in via SphereCast
            Vector3 toCamera = desiredCamPos - anchor;
            float rayLen = toCamera.magnitude;
            if (rayLen > 0.05f && Physics.SphereCast(anchor, collisionProbeRadius, toCamera.normalized, out RaycastHit hit, rayLen, environmentCollisionMask))
            {
                desiredCamPos = anchor + toCamera.normalized * Mathf.Max(minZoomDistance * 0.65f, hit.distance - collisionProbeRadius);
            }

            if (desiredCamPos.y < minimumHeightAboveFloor)
            {
                desiredCamPos.y = minimumHeightAboveFloor;
            }

            transform.position = desiredCamPos;
            transform.LookAt(anchor);
        }
    }
}
