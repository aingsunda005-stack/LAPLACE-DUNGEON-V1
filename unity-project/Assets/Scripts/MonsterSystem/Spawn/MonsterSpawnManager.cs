using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Spawn
{
    [DisallowMultipleComponent]
    public sealed class MonsterSpawnManager : MonoBehaviour
    {
        [Header("Spawn Configuration")]
        [SerializeField] private List<MonsterSpawnPoint> spawnPoints = new List<MonsterSpawnPoint>();
        [SerializeField] private Transform playerTransform;
        [SerializeField, Min(4f)] private float spawnActivationDistance = 28f;
        [SerializeField, Min(1)] private int maxMonstersPerArea = 8;
        [SerializeField] private float despawnDelayAfterDeath = 4f;
        [SerializeField] private ParticleSystem spawnEffectPrefab;

        private readonly Dictionary<string, Queue<MonsterController>> _poolByArchetype = new Dictionary<string, Queue<MonsterController>>();
        private readonly Dictionary<MonsterSpawnPoint, MonsterController> _activeByPoint = new Dictionary<MonsterSpawnPoint, MonsterController>();
        private readonly Dictionary<MonsterSpawnPoint, float> _respawnTimers = new Dictionary<MonsterSpawnPoint, float>();

        private void Start()
        {
            if (playerTransform == null)
            {
                GameObject player = GameObject.FindWithTag("Player");
                if (player != null) playerTransform = player.transform;
            }

            for (int i = 0; i < spawnPoints.Count; i++)
            {
                if (spawnPoints[i] != null && spawnPoints[i].spawnOnDungeonEnter)
                {
                    TrySpawnAtPoint(spawnPoints[i]);
                }
            }
        }

        private void Update()
        {
            for (int i = 0; i < spawnPoints.Count; i++)
            {
                MonsterSpawnPoint pt = spawnPoints[i];
                if (pt == null || pt.monsterData == null) continue;

                if (_activeByPoint.TryGetValue(pt, out MonsterController active) && active != null)
                {
                    if (active.StateMachine.IsDead && !pt.allowRespawn)
                    {
                        continue;
                    }

                    if (active.StateMachine.IsDead && pt.allowRespawn && !_respawnTimers.ContainsKey(pt))
                    {
                        _respawnTimers[pt] = pt.respawnDelaySeconds;
                        StartCoroutine(DespawnToPoolDelayed(active, pt.monsterData.monsterId));
                        _activeByPoint[pt] = null;
                    }
                    continue;
                }

                if (_respawnTimers.TryGetValue(pt, out float timer))
                {
                    timer -= Time.deltaTime;
                    if (timer <= 0f)
                    {
                        _respawnTimers.Remove(pt);
                        TrySpawnAtPoint(pt);
                    }
                    else
                    {
                        _respawnTimers[pt] = timer;
                    }
                }
            }
        }

        public MonsterController TrySpawnAtPoint(MonsterSpawnPoint point)
        {
            if (point == null || point.monsterData == null || point.monsterData.monsterPrefab == null) return null;
            if (MonsterManager.HasInstance && !MonsterManager.Instance.CanSpawnMoreMonsters) return null;
            if (CountActiveInList() >= maxMonstersPerArea) return null;
            if (playerTransform != null && Vector3.Distance(playerTransform.position, point.transform.position) > spawnActivationDistance * 2f)
            {
                return null;
            }

            if (!point.TryGetValidNavMeshPosition(out Vector3 validPos))
            {
                validPos = point.transform.position;
            }

            MonsterController instance = AcquireFromPool(point.monsterData);
            instance.gameObject.SetActive(true);
            instance.InitializeMonster(point.monsterData, validPos, point.patrolWaypoints, point.GetEncounterBounds(), point.roomId);
            _activeByPoint[point] = instance;

            if (spawnEffectPrefab != null)
            {
                Instantiate(spawnEffectPrefab, validPos + Vector3.up * 0.25f, Quaternion.identity);
            }

            return instance;
        }

        private MonsterController AcquireFromPool(MonsterData data)
        {
            if (_poolByArchetype.TryGetValue(data.monsterId, out Queue<MonsterController> queue) && queue.Count > 0)
            {
                return queue.Dequeue();
            }

            GameObject go = Instantiate(data.monsterPrefab);
            MonsterController ctrl = go.GetComponent<MonsterController>();
            if (ctrl == null) ctrl = go.AddComponent<MonsterController>();
            return ctrl;
        }

        private System.Collections.IEnumerator DespawnToPoolDelayed(MonsterController ctrl, string archetypeId)
        {
            yield return new WaitForSeconds(despawnDelayAfterDeath);
            if (ctrl == null) yield break;

            ctrl.gameObject.SetActive(false);
            if (!_poolByArchetype.TryGetValue(archetypeId, out Queue<MonsterController> queue))
            {
                queue = new Queue<MonsterController>();
                _poolByArchetype[archetypeId] = queue;
            }
            queue.Enqueue(ctrl);
        }

        private int CountActiveInList()
        {
            int count = 0;
            foreach (var kv in _activeByPoint)
            {
                if (kv.Value != null && kv.Value.gameObject.activeInHierarchy && !kv.Value.StateMachine.IsDead)
                {
                    count++;
                }
            }
            return count;
        }
    }
}
