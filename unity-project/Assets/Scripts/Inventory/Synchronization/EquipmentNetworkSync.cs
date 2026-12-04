using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;

namespace Laplace.Game.Inventory.Synchronization
{
    public sealed class EquipmentNetworkSync : NetworkBehaviour
    {
        public readonly NetworkVariable<FixedString64Bytes> SyncedWeaponItemId =
            new NetworkVariable<FixedString64Bytes>(writePerm: NetworkVariableWritePermission.Server);
        public readonly NetworkVariable<FixedString64Bytes> SyncedArmorSkinId =
            new NetworkVariable<FixedString64Bytes>(writePerm: NetworkVariableWritePermission.Server);

        [ServerRpc(RequireOwnership = true)]
        public void RequestEquipServerRpc(string instanceId)
        {
            if (!EquipmentManager.HasInstance) return;
            if (EquipmentManager.Instance.TryEquipFromInventory(instanceId))
            {
                ItemInstance weapon = EquipmentManager.Instance.GetEquipped(EquipmentSlotType.Weapon);
                SyncedWeaponItemId.Value = weapon != null ? weapon.itemId : string.Empty;
            }
        }
    }
}
