using System;
using Laplace.Game.CombatSystem.Damage;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Targeting
{
    [DisallowMultipleComponent]
    public sealed class TargetLockManager : MonoBehaviour
    {
        [Header("Dependencies")]
        [SerializeField] private TargetDetection targetDetection;
        [SerializeField] private Transform cameraPivot;
        [SerializeField] private float maxUnlockDistance = 22f;
        [SerializeField] private float cameraFollowSpeed = 8f;

        public DamageReceiver LockedTarget { get; private set; }
        public bool HasTarget => LockedTarget != null && LockedTarget.IsValidTarget;

        public event Action<DamageReceiver> OnTargetChanged;

        private void Update()
        {
            if (LockedTarget == null) return;

            float dist = Vector3.Distance(transform.position, LockedTarget.transform.position);
            if (!LockedTarget.IsValidTarget || dist > maxUnlockDistance)
            {
                ClearTarget();
                return;
            }

            if (cameraPivot != null)
            {
                Vector3 lookDir = LockedTarget.transform.position - cameraPivot.position;
                lookDir.y = 0f;
                if (lookDir.sqrMagnitude > 0.01f)
                {
                    Quaternion desired = Quaternion.LookRotation(lookDir, Vector3.up);
                    cameraPivot.rotation = Quaternion.Slerp(cameraPivot.rotation, desired, cameraFollowSpeed * Time.deltaTime);
                }
            }
        }

        public void ToggleTargetLock()
        {
            if (HasTarget)
            {
                ClearTarget();
                return;
            }

            Vector3 fwd = cameraPivot != null ? cameraPivot.forward : transform.forward;
            DamageReceiver best = targetDetection != null
                ? targetDetection.FindBestTarget(transform.position, fwd)
                : null;
            SetTarget(best);
        }

        public void SwitchTarget()
        {
            if (!HasTarget || targetDetection == null)
            {
                ToggleTargetLock();
                return;
            }

            Vector3 fwd = cameraPivot != null ? cameraPivot.forward : transform.forward;
            DamageReceiver next = targetDetection.FindBestTarget(transform.position, fwd, LockedTarget);
            if (next != null)
            {
                SetTarget(next);
            }
        }

        public void SetTarget(DamageReceiver target)
        {
            LockedTarget = target;
            OnTargetChanged?.Invoke(LockedTarget);
        }

        public void ClearTarget()
        {
            if (LockedTarget == null) return;
            LockedTarget = null;
            OnTargetChanged?.Invoke(null);
        }

        public void FaceLockedTarget(Transform actor)
        {
            if (!HasTarget || actor == null) return;
            Vector3 dir = LockedTarget.transform.position - actor.position;
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f)
            {
                actor.rotation = Quaternion.Slerp(actor.rotation, Quaternion.LookRotation(dir), 16f * Time.deltaTime);
            }
        }
    }
}
