using UnityEngine;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Smoothly interpolates Camera FOV across lobby screen presets.
    /// </summary>
    [RequireComponent(typeof(UnityEngine.Camera))]
    [DisallowMultipleComponent]
    public sealed class CameraTransition : MonoBehaviour
    {
        [SerializeField, Range(2f, 16f)] private float fovDamping = 8f;

        private UnityEngine.Camera _camera;
        private float _targetFov = 42f;

        private void Awake()
        {
            _camera = GetComponent<UnityEngine.Camera>();
            if (_camera != null)
            {
                _targetFov = _camera.fieldOfView;
            }
        }

        private void Update()
        {
            if (_camera == null) return;
            float alpha = 1f - Mathf.Exp(-fovDamping * Time.deltaTime);
            _camera.fieldOfView = Mathf.Lerp(_camera.fieldOfView, _targetFov, alpha);
        }

        public void SetTargetFov(float fovDegrees, bool immediate)
        {
            _targetFov = Mathf.Clamp(fovDegrees, 25f, 70f);
            if (immediate && _camera != null)
            {
                _camera.fieldOfView = _targetFov;
            }
        }
    }
}
