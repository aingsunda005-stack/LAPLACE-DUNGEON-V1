using System.Text;
    using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Transactions;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class TransactionHistoryUI : MonoBehaviour
    {
        [SerializeField] private TransactionHistory historySource;
        [SerializeField] private Text ledgerListText;

        private EconomyTransactionType? activeFilter;

        private void OnEnable()
        {
            if (historySource != null)
            {
                historySource.OnHistoryChanged += RenderRows;
                RenderRows();
            }
        }

        private void OnDisable()
        {
            if (historySource != null)
            {
                historySource.OnHistoryChanged -= RenderRows;
            }
        }

        public void SetFilterAll()
        {
            activeFilter = null;
            RenderRows();
        }

        public void SetFilterType(int typeIndex)
        {
            activeFilter = (EconomyTransactionType)typeIndex;
            RenderRows();
        }

        public void RenderRows()
        {
            if (historySource == null || ledgerListText == null) return;
            var rows = historySource.FilterByType(activeFilter);
            var sb = new StringBuilder();
            for (int i = 0; i < rows.Count && i < 20; i++)
            {
                var r = rows[i];
                string sign = r.amount >= 0 ? "+" : "";
                sb.AppendLine($"[{r.transactionType}] {r.itemName} x{r.quantity} | {sign}{EconomyFormatter.FormatAmount(r.amount)} {r.currencyType} ({r.previousBalance}->{r.newBalance}) [{r.status}]");
            }
            ledgerListText.text = sb.Length > 0 ? sb.ToString() : "No economy transactions recorded yet.";
        }
    }
}
