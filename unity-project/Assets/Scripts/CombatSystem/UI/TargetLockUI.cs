using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Targeting;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CombatSystem.UI
{
    public sealed class TargetLockUI : MonoBehaviour
    {
        [SerializeField] private TargetLockManager targetLockManager;
        [SerializeField] private RectTransform lockReticle;
        [SerializeField] private GameObject targetHudRoot;
        [SerializeField] private TextMeshProUGUI targetNameText;
        [SerializeField] private Image targetHpFill;

        private Camera _mainCamera;
        private DamageReceiver _current;

        private void Awake()
        {
            _mainCamera = Camera.main;
            if (targetLockManager != null)
            {
                targetLockManager.OnTargetChanged += HandleTargetChanged;
            }
            HandleTargetChanged(null);
        }

        private void OnDestroy()
        {
            if (targetLockManager != null)
            {
                targetLockManager.OnTargetChanged -= HandleTargetChanged;
            }
        }

        private void HandleTargetChanged(DamageReceiver target)
        {
            _current = target;
            bool visible = target != null && target.IsValidTarget;
            if (lockReticle != null) lockReticle.gameObject.SetActive(visible);
            if (targetHudRoot != null) targetHudRoot.SetActive(visible);
            if (visible && targetNameText != null) targetNameText.text = target.gameObject.name;
        }

        private void LateUpdate()
        {
            if (_current == null || !_current.IsValidTarget)
            {
                if (targetHudRoot != null && targetHudRoot.activeSelf) HandleTargetChanged(null);
                return;
            }

            if (targetHpFill != null)
            {
                targetHpFill.fillAmount = Mathf.Clamp01(_current.CurrentHp / Mathf.Max(1f, _current.MaxHp));
            }

            if (lockReticle != null && _mainCamera != null)
            {
                Vector3 pos = _mainCamera.WorldToScreenPoint(_current.transform.position + Vector3.up * 1.2f);
                lockReticle.position = pos;
            }
        }
    }
}
