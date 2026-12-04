using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Transactions
{
    public class TransactionManager : MonoBehaviour
    {
        [SerializeField] private TransactionHistory historyStore;

        public event Action<TransactionData> OnTransactionRecorded;

        public void LoadTransactions(IEnumerable<TransactionData> records)
        {
            historyStore?.ReplaceAll(records);
        }

        public void RecordCommittedTransaction(TransactionData tx)
        {
            if (tx == null || !TransactionValidator.IsWellFormed(tx)) return;
            if (historyStore != null && historyStore.ContainsTxId(tx.transactionId)) return;

            historyStore?.AddRecord(tx);
            OnTransactionRecorded?.Invoke(tx);
        }

        public void ClearLocalCache()
        {
            historyStore?.Clear();
        }
    }
}
