using Laplace.Game.CombatSystem.Damage;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Targeting
{
    [DisallowMultipleComponent]
    public sealed class TargetDetection : MonoBehaviour
    {
        [Header("Detection Tuning")]
        [SerializeField] private LayerMask targetLayers = ~0;
        [SerializeField] private float detectionRadius = 18f;
        [SerializeField] private float viewWeight = 6f;

        private readonly Collider[] _buffer = new Collider[24];

        public DamageReceiver FindBestTarget(Vector3 origin, Vector3 forward, DamageReceiver exclude = null)
        {
            int count = Physics.OverlapSphereNonAlloc(origin, detectionRadius, _buffer, targetLayers, QueryTriggerInteraction.Ignore);
            DamageReceiver best = null;
            float bestScore = float.MaxValue;

            Vector3 flatForward = new Vector3(forward.x, 0f, forward.z).normalized;
            if (flatForward.sqrMagnitude < 0.001f) flatForward = Vector3.forward;

            for (int i = 0; i < count; i++)
            {
                Collider col = _buffer[i];
                if (col == null) continue;
                if (!col.TryGetComponent(out DamageReceiver candidate)) continue;
                if (!candidate.IsValidTarget || candidate == exclude) continue;

                Vector3 delta = candidate.transform.position - origin;
                delta.y = 0f;
                float dist = delta.magnitude;
                if (dist > detectionRadius) continue;

                float dot = dist > 0.01f ? Vector3.Dot(flatForward, delta / dist) : 1f;
                float score = dist + (1f - dot) * viewWeight;
                if (score < bestScore)
                {
                    bestScore = score;
                    best = candidate;
                }
            }

            return best;
        }
    }
}
