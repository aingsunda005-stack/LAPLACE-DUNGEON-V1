using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterPatrolAI : MonoBehaviour
    {
        private Transform[] _waypoints;
        private MonsterAIData _aiData;
        private int _currentIndex;
        private float _waitTimer;

        public void Configure(Transform[] waypoints, MonsterAIData aiData)
        {
            _waypoints = waypoints;
            _aiData = aiData;
            _currentIndex = 0;
            _waitTimer = 0f;
        }

        public void TickPatrol(NavMeshAgent agent, float dt)
        {
            if (agent == null || !agent.enabled || _waypoints == null || _waypoints.Length == 0) return;

            agent.speed = _aiData != null ? _aiData.patrolSpeed : 2.1f;

            if (_waitTimer > 0f)
            {
                _waitTimer -= dt;
                agent.isStopped = true;
                return;
            }

            Transform wp = _waypoints[_currentIndex % _waypoints.Length];
            if (wp == null) return;

            agent.isStopped = false;
            if (!agent.hasPath || Vector3.Distance(agent.destination, wp.position) > 0.5f)
            {
                agent.SetDestination(wp.position);
            }

            if (!agent.pathPending && agent.remainingDistance <= 0.45f)
            {
                _waitTimer = _aiData != null ? _aiData.waypointWaitSeconds : 1.2f;
                if (_aiData != null && _aiData.useRandomPatrol && _waypoints.Length > 1)
                {
                    _currentIndex = Random.Range(0, _waypoints.Length);
                }
                else
                {
                    _currentIndex = (_currentIndex + 1) % _waypoints.Length;
                }
            }
        }
    }
}
