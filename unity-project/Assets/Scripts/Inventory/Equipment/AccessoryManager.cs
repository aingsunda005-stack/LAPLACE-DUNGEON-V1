using System.Collections.Generic;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class AccessoryManager : MonoBehaviour
    {
        [Header("Configurable Slot Limit")]
        [SerializeField, Range(2, 5)] private int maxAccessorySlots = 4;

        [Header("Body Attachment Transforms")]
        [SerializeField] private Transform ringFingerMount;
        [SerializeField] private Transform necklaceChestMount;
        [SerializeField] private Transform braceletWristMount;
        [SerializeField] private Transform earringsHeadMount;
        [SerializeField] private Transform specialAureoleMount;

        private readonly Dictionary<EquipmentSlotType, GameObject> _spawned = new Dictionary<EquipmentSlotType, GameObject>();

        public int MaxAccessorySlots => maxAccessorySlots;

        public void SetMaxAccessorySlots(int cap)
        {
            maxAccessorySlots = Mathf.Clamp(cap, 2, 5);
        }

        public void AttachAccessoryVisual(EquipmentSlotType slot, AccessoryData data, GameObject skinOverridePrefab = null)
        {
            ClearAccessoryVisual(slot);
            if (data == null) return;
            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : data.accessoryModelPrefab;
            if (prefab == null) return;

            Transform mount = slot switch
            {
                EquipmentSlotType.Ring => ringFingerMount,
                EquipmentSlotType.Necklace => necklaceChestMount,
                EquipmentSlotType.Bracelet => braceletWristMount,
                EquipmentSlotType.Earrings => earringsHeadMount,
                _ => specialAureoleMount,
            };

            if (mount != null)
            {
                GameObject obj = Instantiate(prefab, mount);
                obj.transform.localPosition = Vector3.zero;
                obj.transform.localRotation = Quaternion.identity;
                _spawned[slot] = obj;
            }
        }

        public void ClearAccessoryVisual(EquipmentSlotType slot)
        {
            if (_spawned.TryGetValue(slot, out GameObject obj) && obj != null)
            {
                Destroy(obj);
            }
            _spawned.Remove(slot);
        }
    }
}
