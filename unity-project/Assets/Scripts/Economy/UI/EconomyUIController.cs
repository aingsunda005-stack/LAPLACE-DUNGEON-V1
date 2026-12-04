using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Currency;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class EconomyUIController : MonoBehaviour
    {
        [Header("Currency HUD")]
        [SerializeField] private Text goldBalanceText;
        [SerializeField] private Text diamondBalanceText;
        [SerializeField] private Text toastFeedbackText;

        [Header("Panels")]
        [SerializeField] private ShopUIController shopPanel;
        [SerializeField] private DailyRewardUI dailyRewardPanel;
        [SerializeField] private TreasureRewardUI treasurePanel;
        [SerializeField] private TransactionHistoryUI transactionHistoryPanel;

        private void OnEnable()
        {
            var economy = EconomyManager.Instance;
            if (economy != null && economy.Currencies != null)
            {
                economy.Currencies.OnBalanceChanged += HandleBalanceChanged;
                economy.OnEconomyError += ShowErrorToast;
                RefreshAllCounters();
            }
        }

        private void OnDisable()
        {
            var economy = EconomyManager.Instance;
            if (economy != null && economy.Currencies != null)
            {
                economy.Currencies.OnBalanceChanged -= HandleBalanceChanged;
                economy.OnEconomyError -= ShowErrorToast;
            }
        }

        private void HandleBalanceChanged(CurrencyType type, long prev, long current)
        {
            RefreshAllCounters();
            long delta = current - prev;
            if (delta != 0 && toastFeedbackText != null)
            {
                string sign = delta > 0 ? "+" : "";
                toastFeedbackText.text = $"{type}: {sign}{EconomyFormatter.FormatAmount(delta)}";
            }
        }

        public void RefreshAllCounters()
        {
            var currencies = EconomyManager.Instance?.Currencies;
            if (currencies == null) return;
            if (goldBalanceText != null)
                goldBalanceText.text = EconomyFormatter.FormatAmount(currencies.GoldBalance);
            if (diamondBalanceText != null)
                diamondBalanceText.text = EconomyFormatter.FormatAmount(currencies.DiamondBalance);
        }

        public void ShowErrorToast(string message)
        {
            if (toastFeedbackText != null)
            {
                toastFeedbackText.text = message;
            }
        }
    }
}
