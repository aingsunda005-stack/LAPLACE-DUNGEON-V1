using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Utilities
{
    [DisallowMultipleComponent]
    public sealed class ItemTransactionHandler : MonoBehaviour
    {
        private readonly HashSet<string> _processedTxIds = new HashSet<string>();

        public bool HasProcessed(string txId)
        {
            return !string.IsNullOrEmpty(txId) && _processedTxIds.Contains(txId);
        }

        public bool MarkProcessed(string txId)
        {
            if (string.IsNullOrEmpty(txId)) return false;
            return _processedTxIds.Add(txId);
        }
    }
}
