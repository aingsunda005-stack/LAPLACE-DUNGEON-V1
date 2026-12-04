using System;
using Laplace.Game.Inventory.Items;

namespace Laplace.Game.Inventory.Core
{
    [Serializable]
    public sealed class InventorySlot
    {
        public int slotIndex;
        public ItemInstance item;

        public bool IsEmpty => item == null || item.quantity <= 0;

        public InventorySlot(int index)
        {
            slotIndex = index;
            item = null;
        }
    }
}
