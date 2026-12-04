using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [DisallowMultipleComponent]
    public sealed class WeaponManager : MonoBehaviour
    {
        [Header("Character Attachment Transforms")]
        [SerializeField] private Transform rightHandMount;
        [SerializeField] private Transform leftHandMount;

        private GameObject _spawnedMain;
        private GameObject _spawnedOffhand;

        public void AttachWeaponVisual(WeaponData weaponData, GameObject skinOverridePrefab = null)
        {
            ClearWeaponVisuals();
            if (weaponData == null || rightHandMount == null) return;

            GameObject prefab = skinOverridePrefab != null ? skinOverridePrefab : weaponData.weaponModelPrefab;
            if (prefab != null)
            {
                _spawnedMain = Instantiate(prefab, rightHandMount);
                _spawnedMain.transform.localPosition = Vector3.zero;
                _spawnedMain.transform.localRotation = Quaternion.identity;

                if (weaponData.weaponType == WeaponType.DualBlades && leftHandMount != null)
                {
                    _spawnedOffhand = Instantiate(prefab, leftHandMount);
                    _spawnedOffhand.transform.localPosition = Vector3.zero;
                    _spawnedOffhand.transform.localRotation = Quaternion.identity;
                }
            }
        }

        public void ClearWeaponVisuals()
        {
            if (_spawnedMain != null) Destroy(_spawnedMain);
            if (_spawnedOffhand != null) Destroy(_spawnedOffhand);
            _spawnedMain = null;
            _spawnedOffhand = null;
        }
    }
}
