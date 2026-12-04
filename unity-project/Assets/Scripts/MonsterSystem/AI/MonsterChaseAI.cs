using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterChaseAI : MonoBehaviour
    {
        private MonsterAIData _aiData;
        private Vector3 _originPosition;
        private Bounds _encounterBounds;
        private float _lastPathUpdateTime;

        public void Configure(MonsterAIData aiData, Vector3 spawnOrigin, Bounds encounterBounds)
        {
            _aiData = aiData;
            _originPosition = spawnOrigin;
            _encounterBounds = encounterBounds;
            _lastPathUpdateTime = -10f;
        }

        public void ChaseTarget(Vector3 targetPosition, NavMeshAgent agent, float speedMultiplier = 1f)
        {
            if (agent == null || !agent.enabled) return;

            Vector3 clampedTarget = _encounterBounds.size.sqrMagnitude > 1f
                ? _encounterBounds.ClosestPoint(targetPosition)
                : targetPosition;

            agent.isStopped = false;
            agent.speed = (_aiData != null ? _aiData.chaseSpeed : 4.1f) * speedMultiplier;

            // Throttle SetDestination calls for Android CPU optimization
            if (Time.time - _lastPathUpdateTime >= 0.15f)
            {
                agent.SetDestination(clampedTarget);
                _lastPathUpdateTime = Time.time;
            }
        }

        public void ReturnToOrigin(NavMeshAgent agent)
        {
            if (agent == null || !agent.enabled) return;
            agent.isStopped = false;
            agent.speed = (_aiData != null ? _aiData.patrolSpeed : 2.1f) * 1.25f;
            agent.SetDestination(_originPosition);
        }
    }
}
