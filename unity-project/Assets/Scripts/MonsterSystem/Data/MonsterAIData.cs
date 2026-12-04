using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [CreateAssetMenu(
        fileName = "MonsterAI_New",
        menuName = "Laplace/Monster System/Monster AI Data")]
    public sealed class MonsterAIData : ScriptableObject
    {
        [Header("Vision & Detection")]
        [Min(2f)] public float detectionRadius = 9f;
        [Range(30f, 360f)] public float fieldOfViewDegrees = 135f;
        [Min(5f)] public float loseTargetDistance = 16f;
        [Min(0f)] public float sixthSenseProximityRadius = 2.2f;

        [Header("NavMesh Movement")]
        [Min(0.5f)] public float patrolSpeed = 2.1f;
        [Min(1f)] public float chaseSpeed = 4.1f;
        [Min(0f)] public float waypointWaitSeconds = 1.2f;
        public bool useRandomPatrol = false;

        [Header("Android Performance")]
        [Range(0.05f, 0.4f)] public float aiTickIntervalSeconds = 0.1f;
        [Min(1f)] public float maxChaseRadiusFromSpawn = 20f;
    }
}
