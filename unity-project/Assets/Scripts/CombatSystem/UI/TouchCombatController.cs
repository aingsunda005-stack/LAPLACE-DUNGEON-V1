using Laplace.Game.CombatSystem.Core;
using UnityEngine;
using UnityEngine.EventSystems;

namespace Laplace.Game.CombatSystem.UI
{
    /// <summary>
    /// Multi-touch Android Landscape controller mapping virtual joystick drag + action buttons to CombatController.
    /// Supports configurable button scale/position presets.
    /// </summary>
    public sealed class TouchCombatController : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        [Header("Target Combat Controller")]
        [SerializeField] private CombatController combatController;

        [Header("Virtual Joystick")]
        [SerializeField] private RectTransform joystickBase;
        [SerializeField] private RectTransform joystickHandle;
        [SerializeField] private float joystickRadius = 72f;

        [Header("Responsive Layout")]
        [Range(0.75f, 1.35f)]
        [SerializeField] private float controlScale = 1f;
        [SerializeField] private RectTransform rightActionCluster;

        private Vector2 _joystickOrigin;
        private int _activePointerId = -1;

        private void Awake()
        {
            if (rightActionCluster != null)
            {
                rightActionCluster.localScale = Vector3.one * controlScale;
            }
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            if (_activePointerId != -1) return;
            _activePointerId = eventData.pointerId;
            if (joystickBase != null)
            {
                _joystickOrigin = joystickBase.position;
                UpdateJoystick(eventData.position);
            }
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (eventData.pointerId != _activePointerId) return;
            UpdateJoystick(eventData.position);
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId != _activePointerId) return;
            _activePointerId = -1;
            if (joystickHandle != null) joystickHandle.anchoredPosition = Vector2.zero;
            combatController?.SetMoveInput(Vector2.zero);
        }

        private void UpdateJoystick(Vector2 pointerPos)
        {
            Vector2 delta = Vector2.ClampMagnitude(pointerPos - _joystickOrigin, joystickRadius);
            if (joystickHandle != null) joystickHandle.anchoredPosition = delta;
            combatController?.SetMoveInput(delta / Mathf.Max(1f, joystickRadius));
        }

        public void OnBasicAttackPressed() => combatController?.RequestBasicAttack();
        public void OnHeavyAttackPressed() => combatController?.RequestHeavyAttack(false);
        public void OnDodgePressed() => combatController?.RequestDodge();
        public void OnBlockDown() => combatController?.SetBlockHeld(true);
        public void OnBlockUp() => combatController?.SetBlockHeld(false);
        public void OnTargetLockPressed() => combatController?.ToggleTargetLock();
        public void OnSwitchTargetPressed() => combatController?.SwitchTarget();
        public void OnSkill1Pressed() => combatController?.RequestSkill(0);
        public void OnSkill2Pressed() => combatController?.RequestSkill(1);
        public void OnSkill3Pressed() => combatController?.RequestSkill(2);
        public void OnUltimatePressed() => combatController?.RequestUltimate();
    }
}
