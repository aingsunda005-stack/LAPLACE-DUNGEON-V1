using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class ArmorManager : MonoBehaviour
    {
        [Header("Armor Attachment Transforms")]
        [SerializeField] private Transform chestMount;
        [SerializeField] private Transform headMount;
        [SerializeField] private Transform leftGloveMount;
        [SerializeField] private Transform rightGloveMount;
        [SerializeField] private Transform leftBootMount;
        [SerializeField] private Transform rightBootMount;

        private readonly Dictionary<EquipmentSlotType, List<GameObject>> _spawned = new Dictionary<EquipmentSlotType, List<GameObject>>();

        public void AttachArmorVisual(EquipmentSlotType slot, ArmorData armorData, GameObject skinOverridePrefab = null)
        {
            ClearArmorSlotVisual(slot);
            if (armorData == null) return;
            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : armorData.armorModelPrefab;
            if (prefab == null) return;

            List<GameObject> spawnedList = new List<GameObject>(2);
            if (slot == EquipmentSlotType.Armor && chestMount != null)
                spawnedList.Add(SpawnAttached(prefab, chestMount));
            else if (slot == EquipmentSlotType.Helmet && headMount != null)
                spawnedList.Add(SpawnAttached(prefab, headMount));
            else if (slot == EquipmentSlotType.Gloves)
            {
                if (leftGloveMount != null) spawnedList.Add(SpawnAttached(prefab, leftGloveMount));
                if (rightGloveMount != null) spawnedList.Add(SpawnAttached(prefab, rightGloveMount));
            }
            else if (slot == EquipmentSlotType.Boots)
            {
                if (leftBootMount != null) spawnedList.Add(SpawnAttached(prefab, leftBootMount));
                if (rightBootMount != null) spawnedList.Add(SpawnAttached(prefab, rightBootMount));
            }
            _spawned[slot] = spawnedList;
        }

        public void ClearArmorSlotVisual(EquipmentSlotType slot)
        {
            if (!_spawned.TryGetValue(slot, out List<GameObject> list)) return;
            for (int i = 0; i < list.Count; i++)
            {
                if (list[i] != null) Destroy(list[i]);
            }
            _spawned.Remove(slot);
        }

        private static GameObject SpawnAttached(GameObject prefab, Transform mount)
        {
            GameObject obj = Instantiate(prefab, mount);
            obj.transform.localPosition = Vector3.zero;
            obj.transform.localRotation = Quaternion.identity;
            return obj;
        }
    }
}
