using UnityEngine;

namespace Laplace.Game.WorldSystem.Interaction
{
    /// <summary>
    /// Scans nearby colliders using Physics.OverlapSphereNonAlloc (zero GC) to identify the closest interactable object.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class InteractionDetector : MonoBehaviour
    {
        [SerializeField] private float scanRadius = 3.5f;
        [SerializeField] private LayerMask interactableLayerMask = ~0;

        private readonly Collider[] _overlapBuffer = new Collider[16];

        public IWorldInteractable NearestInteractable { get; private set; }

        private void FixedUpdate()
        {
            int hits = Physics.OverlapSphereNonAlloc(transform.position, scanRadius, _overlapBuffer, interactableLayerMask);
            float bestDistSqr = float.MaxValue;
            IWorldInteractable best = null;

            for (int i = 0; i < hits; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null) continue;
                var candidate = col.GetComponent<IWorldInteractable>() ?? col.GetComponentInParent<IWorldInteractable>();
                if (candidate == null || !candidate.CanInteract) continue;

                float distSqr = (candidate.InteractTransform.position - transform.position).sqrMagnitude;
                float maxDist = candidate.MaxInteractDistance;
                if (distSqr <= maxDist * maxDist && distSqr < bestDistSqr)
                {
                    bestDistSqr = distSqr;
                    best = candidate;
                }
            }

            NearestInteractable = best;
        }
    }
}
