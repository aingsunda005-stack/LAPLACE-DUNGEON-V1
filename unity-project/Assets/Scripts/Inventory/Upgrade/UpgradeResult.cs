using System;

namespace Laplace.Game.Inventory.Upgrade
{
    [Serializable]
    public sealed class UpgradeResult
    {
        public string transactionId;
        public string instanceId;
        public string itemName;
        public int fromLevel;
        public int toLevel;
        public bool success;
        public bool protectionUsed;
        public int goldSpent;
        public int materialsSpent;
        public long timestampUnixMs;
        public string message;
    }
}
