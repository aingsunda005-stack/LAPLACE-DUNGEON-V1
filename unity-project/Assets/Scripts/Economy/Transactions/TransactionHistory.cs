using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Transactions
{
    public class TransactionHistory : MonoBehaviour
    {
        [SerializeField] private int maxCachedEntries = 100;

        private readonly List<TransactionData> entries = new List<TransactionData>();
        private readonly HashSet<string> knownIds = new HashSet<string>();

        public IReadOnlyList<TransactionData> Entries => entries;
        public event Action OnHistoryChanged;

        public bool ContainsTxId(string txId)
        {
            return !string.IsNullOrEmpty(txId) && knownIds.Contains(txId);
        }

        public void AddRecord(TransactionData tx)
        {
            if (tx == null || string.IsNullOrEmpty(tx.transactionId)) return;
            if (!knownIds.Add(tx.transactionId)) return;

            entries.Insert(0, tx);
            if (entries.Count > maxCachedEntries)
            {
                var removed = entries[entries.Count - 1];
                entries.RemoveAt(entries.Count - 1);
                knownIds.Remove(removed.transactionId);
            }
            OnHistoryChanged?.Invoke();
        }

        public void ReplaceAll(IEnumerable<TransactionData> records)
        {
            entries.Clear();
            knownIds.Clear();
            if (records != null)
            {
                foreach (var rec in records)
                {
                    if (rec == null || string.IsNullOrEmpty(rec.transactionId)) continue;
                    if (knownIds.Add(rec.transactionId))
                    {
                        entries.Add(rec);
                    }
                }
            }
            OnHistoryChanged?.Invoke();
        }

        public List<TransactionData> FilterByType(EconomyTransactionType? filterType)
        {
            if (!filterType.HasValue) return new List<TransactionData>(entries);
            var filtered = new List<TransactionData>();
            for (int i = 0; i < entries.Count; i++)
            {
                if (entries[i].transactionType == filterType.Value)
                {
                    filtered.Add(entries[i]);
                }
            }
            return filtered;
        }

        public void Clear()
        {
            entries.Clear();
            knownIds.Clear();
            OnHistoryChanged?.Invoke();
        }
    }
}
