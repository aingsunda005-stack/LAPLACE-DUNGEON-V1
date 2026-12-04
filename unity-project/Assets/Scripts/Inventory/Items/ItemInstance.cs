using System;

namespace Laplace.Game.Inventory.Items
{
    [Serializable]
    public sealed class ItemInstance
    {
        public string instanceId;
        public string itemId;
        public int quantity = 1;
        public int upgradeLevel = 0;
        public bool isLocked;
        public bool isFavorite;
        public string appliedSkinId;
        public long obtainedUnixMs;

        public ItemInstance() { }

        public ItemInstance(string itemId, int quantity = 1, int upgradeLevel = 0)
        {
            this.instanceId = Guid.NewGuid().ToString("N");
            this.itemId = itemId;
            this.quantity = Math.Max(1, quantity);
            this.upgradeLevel = Math.Max(0, upgradeLevel);
            this.obtainedUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        }

        public ItemInstance CloneWithNewId(int newQuantity)
        {
            return new ItemInstance
            {
                instanceId = Guid.NewGuid().ToString("N"),
                itemId = this.itemId,
                quantity = Math.Max(1, newQuantity),
                upgradeLevel = this.upgradeLevel,
                isLocked = false,
                isFavorite = false,
                appliedSkinId = this.appliedSkinId,
                obtainedUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            };
        }
    }
}
