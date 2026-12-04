using TMPro;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    public sealed class DamageNumberUI : MonoBehaviour
    {
        [SerializeField] private TextMeshProUGUI valueText;
        [SerializeField] private float floatSpeed = 1.4f;
        [SerializeField] private float lifetime = 0.8f;

        private float _age;
        private Vector3 _worldOrigin;
        private Camera _mainCamera;
        private System.Action<DamageNumberUI> _onRecycle;

        public void Initialize(int damage, bool isCritical, Vector3 worldPos, Camera cam, System.Action<DamageNumberUI> onRecycle)
        {
            _worldOrigin = worldPos + new Vector3(Random.Range(-0.25f, 0.25f), 0.35f, Random.Range(-0.2f, 0.2f));
            _mainCamera = cam;
            _onRecycle = onRecycle;
            _age = 0f;

            if (valueText != null)
            {
                valueText.text = isCritical ? $"{damage}!" : damage.ToString();
                valueText.color = isCritical ? new Color(1f, 0.78f, 0.18f, 1f) : Color.white;
                valueText.fontSize = isCritical ? 34f : 26f;
            }

            gameObject.SetActive(true);
            UpdateScreenPosition();
        }

        private void Update()
        {
            _age += Time.deltaTime;
            _worldOrigin.y += floatSpeed * Time.deltaTime;
            UpdateScreenPosition();

            if (_age >= lifetime)
            {
                gameObject.SetActive(false);
                _onRecycle?.Invoke(this);
            }
        }

        private void UpdateScreenPosition()
        {
            if (_mainCamera == null) return;
            Vector3 screenPos = _mainCamera.WorldToScreenPoint(_worldOrigin);
            transform.position = screenPos;
        }
    }
}
