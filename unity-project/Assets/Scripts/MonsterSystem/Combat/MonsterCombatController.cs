using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.Combat
{
    [DisallowMultipleComponent]
    public sealed class MonsterCombatController : MonoBehaviour
    {
        [SerializeField] private NavMeshAgent navAgent;
        [SerializeField] private float turnSpeed = 9f;

        public void FaceTarget(Vector3 targetPosition)
        {
            Vector3 dir = targetPosition - transform.position;
            dir.y = 0f;
            if (dir.sqrMagnitude < 0.001f) return;

            Quaternion targetRot = Quaternion.LookRotation(dir.normalized);
            transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Time.deltaTime * turnSpeed);
        }

        public void ApplyKnockback(Vector3 direction, float force, float resistance)
        {
            float effective = Mathf.Max(0f, force * (1f - Mathf.Clamp01(resistance)));
            if (effective <= 0.05f) return;

            Vector3 delta = direction.normalized * (effective * 0.25f);
            delta.y = 0f;

            if (navAgent != null && navAgent.enabled)
            {
                navAgent.Move(delta);
            }
            else
            {
                transform.position += delta;
            }
        }
    }
}
