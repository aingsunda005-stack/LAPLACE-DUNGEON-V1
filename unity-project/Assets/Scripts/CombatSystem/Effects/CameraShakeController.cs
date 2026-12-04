using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    [DisallowMultipleComponent]
    public sealed class CameraShakeController : MonoBehaviour
    {
        [SerializeField] private float maxOffsetAmplitude = 0.25f;
        [SerializeField] private float frequency = 28f;

        private float _trauma;
        private float _duration;
        private float _elapsed;
        private Vector3 _baseLocalPosition;

        private void Awake()
        {
            _baseLocalPosition = transform.localPosition;
        }

        public void TriggerShake(float intensity, float durationSeconds)
        {
            _trauma = Mathf.Clamp01(Mathf.Max(_trauma, intensity));
            _duration = Mathf.Max(0.08f, durationSeconds);
            _elapsed = 0f;
        }

        private void LateUpdate()
        {
            if (_trauma <= 0.001f)
            {
                transform.localPosition = _baseLocalPosition;
                return;
            }

            _elapsed += Time.deltaTime;
            float fade = Mathf.Clamp01(1f - (_elapsed / _duration));
            float amp = _trauma * fade * maxOffsetAmplitude;

            float x = (Mathf.PerlinNoise(Time.time * frequency, 0f) - 0.5f) * 2f * amp;
            float y = (Mathf.PerlinNoise(0f, Time.time * frequency) - 0.5f) * 2f * amp;
            transform.localPosition = _baseLocalPosition + new Vector3(x, y, 0f);

            if (_elapsed >= _duration)
            {
                _trauma = 0f;
                transform.localPosition = _baseLocalPosition;
            }
        }
    }
}
