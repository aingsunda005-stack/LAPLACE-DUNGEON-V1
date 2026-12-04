using System.Collections;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillExecutor : MonoBehaviour
    {
        [SerializeField] private int defaultPoolSizePerPrefab = 3;
        private readonly Dictionary<GameObject, Queue<GameObject>> _vfxPool = new Dictionary<GameObject, Queue<GameObject>>();

        public void ExecutePooledSkillVfx(CharacterSkillData skill, CharacterStats stats, Vector3 worldPosition)
        {
            if (skill == null || skill.vfxPrefab == null) return;
            SpawnPooledVfx(skill.vfxPrefab, worldPosition, transform.rotation, 1.8f);
        }

        public void SpawnPooledVfx(GameObject prefab, Vector3 position, Quaternion rotation, float returnAfterSeconds)
        {
            if (prefab == null) return;
            if (!_vfxPool.TryGetValue(prefab, out Queue<GameObject> queue))
            {
                queue = new Queue<GameObject>(defaultPoolSizePerPrefab);
                _vfxPool[prefab] = queue;
            }

            GameObject instance = queue.Count > 0 ? queue.Dequeue() : Instantiate(prefab);
            instance.transform.SetPositionAndRotation(position, rotation);
            instance.SetActive(true);
            StartCoroutine(ReturnAfterDelay(prefab, instance, returnAfterSeconds));
        }

        private IEnumerator ReturnAfterDelay(GameObject prefab, GameObject instance, float delay)
        {
            yield return new WaitForSeconds(delay);
            if (instance == null) yield break;
            instance.SetActive(false);
            if (_vfxPool.TryGetValue(prefab, out Queue<GameObject> queue))
            {
                queue.Enqueue(instance);
            }
        }
    }
}
