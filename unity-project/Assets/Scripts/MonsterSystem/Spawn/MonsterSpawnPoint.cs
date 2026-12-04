using Laplace.Game.MonsterSystem.Data;
using UnityEngine;
using UnityEngine.AI;

namespace Laplace.Game.MonsterSystem.Spawn
{
    public sealed class MonsterSpawnPoint : MonoBehaviour
    {
        [Header("Spawn Archetype")]
        public MonsterData monsterData;
        public string roomId = "room_combat_01";
        public bool spawnOnDungeonEnter = true;
        public bool allowRespawn = false;
        [Min(5f)] public float respawnDelaySeconds = 25f;

        [Header("Patrol Route")]
        public Transform[] patrolWaypoints;

        [Header("Encounter Bounds")]
        public Vector3 encounterAreaSize = new Vector3(24f, 8f, 24f);

        public Bounds GetEncounterBounds()
        {
            return new Bounds(transform.position, encounterAreaSize);
        }

        public bool TryGetValidNavMeshPosition(out Vector3 validPosition)
        {
            if (NavMesh.SamplePosition(transform.position, out NavMeshHit hit, 3.0f, NavMesh.AllAreas))
            {
                validPosition = hit.position;
                return true;
            }

            validPosition = transform.position;
            return false;
        }
    }
}
