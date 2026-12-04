using System;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Equipment
{
    [Serializable]
    public sealed class EquipmentSlot
    {
        public EquipmentSlotType slotType;
        public Transform attachmentTransform;
        [NonSerialized] public ItemInstance equippedItem;
        [NonSerialized] public GameObject spawnedVisual;

        public bool HasItem => equippedItem != null;
    }
}
