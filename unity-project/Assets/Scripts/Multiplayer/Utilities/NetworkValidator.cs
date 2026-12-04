using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Multiplayer.Utilities
{
    public class NetworkValidator
    {
        private readonly Dictionary<ulong, Queue<float>> requestHistory = new Dictionary<ulong, Queue<float>>();

        public bool CheckRateLimit(ulong clientId, int maxRequestsPerSecond)
        {
            float now = Time.unscaledTime;
            if (!requestHistory.TryGetValue(clientId, out var queue))
            {
                queue = new Queue<float>();
                requestHistory[clientId] = queue;
            }

            while (queue.Count > 0 && now - queue.Peek() > 1.0f)
            {
                queue.Dequeue();
            }

            if (queue.Count >= maxRequestsPerSecond)
                return false;

            queue.Enqueue(now);
            return true;
        }

        public bool ValidateMovementStep(
            Vector3 previousPosition,
            Vector3 requestedPosition,
            float deltaTime,
            float maxMoveSpeed,
            float toleranceMultiplier,
            out Vector3 correctedPosition)
        {
            float dt = Mathf.Clamp(deltaTime, 0.016f, 0.5f);
            float maxDistance = maxMoveSpeed * toleranceMultiplier * dt + 0.4f;
            float distance = Vector3.Distance(previousPosition, requestedPosition);

            if (distance > maxDistance && distance > 0.001f)
            {
                Vector3 dir = (requestedPosition - previousPosition).normalized;
                correctedPosition = previousPosition + dir * maxDistance;
                return false;
            }

            correctedPosition = requestedPosition;
            return true;
        }

        public void ClearClient(ulong clientId)
        {
            requestHistory.Remove(clientId);
        }
    }
}
