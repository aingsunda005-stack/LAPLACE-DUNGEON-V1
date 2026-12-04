using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterDetection : MonoBehaviour
    {
        [SerializeField] private LayerMask occlusionMask = ~0;
        private MonsterAIData _aiData;
        private Bounds _encounterBounds;
        private Transform _cachedPlayer;
        private bool _hasTarget;

        public bool HasTarget => _hasTarget;

        public void Configure(MonsterAIData aiData, Bounds encounterBounds)
        {
            _aiData = aiData;
            _encounterBounds = encounterBounds;
            _hasTarget = false;
        }

        public Transform DetectTarget(Transform selfTransform)
        {
            if (_cachedPlayer == null)
            {
                GameObject go = GameObject.FindWithTag("Player");
                if (go != null) _cachedPlayer = go.transform;
            }
            if (_cachedPlayer == null) return null;

            if (_cachedPlayer.TryGetComponent(out DamageReceiver playerReceiver) && !playerReceiver.IsValidTarget)
            {
                _hasTarget = false;
                return null;
            }

            float detectRadius = _aiData != null ? _aiData.detectionRadius : 9f;
            float loseRadius = _aiData != null ? _aiData.loseTargetDistance : 16f;
            float fovDeg = _aiData != null ? _aiData.fieldOfViewDegrees : 135f;
            float sixthSense = _aiData != null ? _aiData.sixthSenseProximityRadius : 2.2f;

            Vector3 toPlayer = _cachedPlayer.position - selfTransform.position;
            toPlayer.y = 0f;
            float dist = toPlayer.magnitude;

            if (_hasTarget)
            {
                bool insideBounds = _encounterBounds.size.sqrMagnitude <= 1f || _encounterBounds.Contains(_cachedPlayer.position);
                if (dist > loseRadius || !insideBounds)
                {
                    _hasTarget = false;
                    return null;
                }
                return _cachedPlayer;
            }

            if (dist > detectRadius) return null;

            if (dist <= sixthSense || fovDeg >= 359f)
            {
                _hasTarget = true;
                return _cachedPlayer;
            }

            float dot = Vector3.Dot(selfTransform.forward, toPlayer.normalized);
            float minDot = Mathf.Cos((fovDeg * 0.5f) * Mathf.Deg2Rad);
            if (dot < minDot) return null;

            Vector3 eye = selfTransform.position + Vector3.up * 1.2f;
            Vector3 targetCenter = _cachedPlayer.position + Vector3.up * 1.1f;
            if (Physics.Linecast(eye, targetCenter, out RaycastHit hit, occlusionMask, QueryTriggerInteraction.Ignore))
            {
                if (hit.transform != _cachedPlayer) return null;
            }

            _hasTarget = true;
            return _cachedPlayer;
        }
    }
}
