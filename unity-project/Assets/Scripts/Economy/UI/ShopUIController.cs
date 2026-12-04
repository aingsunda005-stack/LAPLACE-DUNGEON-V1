using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Shop;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class ShopUIController : MonoBehaviour
    {
        [Header("Merchant Header")]
        [SerializeField] private GameObject rootPanel;
        [SerializeField] private Text merchantNameText;
        [SerializeField] private Text merchantDialogueText;

        [Header("Purchase Confirmation")]
        [SerializeField] private GameObject confirmModal;
        [SerializeField] private Text confirmSummaryText;
        [SerializeField] private Text quantityLabelText;

        private ShopItemData pendingItem;
        private int selectedQuantity = 1;

        private void OnEnable()
        {
            if (ShopManager.Instance != null)
            {
                ShopManager.Instance.OnShopOpened += HandleShopOpened;
                ShopManager.Instance.OnShopClosed += HandleShopClosed;
            }
        }

        private void OnDisable()
        {
            if (ShopManager.Instance != null)
            {
                ShopManager.Instance.OnShopOpened -= HandleShopOpened;
                ShopManager.Instance.OnShopClosed -= HandleShopClosed;
            }
        }

        private void HandleShopOpened(ShopData shop)
        {
            if (rootPanel != null) rootPanel.SetActive(true);
            if (merchantNameText != null) merchantNameText.text = $"{shop.npcName} ({shop.merchantType})";
            if (merchantDialogueText != null) merchantDialogueText.text = shop.npcDialogue;
        }

        private void HandleShopClosed()
        {
            if (rootPanel != null) rootPanel.SetActive(false);
            if (confirmModal != null) confirmModal.SetActive(false);
        }

        public void OpenBuyConfirmation(ShopItemData listing, int quantity)
        {
            pendingItem = listing;
            selectedQuantity = Mathf.Clamp(quantity, 1, 99);
            long total = CurrencyCalculator.ComputePurchaseTotal(listing.buyPrice, selectedQuantity);

            if (quantityLabelText != null) quantityLabelText.text = $"x{selectedQuantity}";
            if (confirmSummaryText != null)
            {
                confirmSummaryText.text =
                    $"Buy {selectedQuantity}x {listing.displayName} for {EconomyFormatter.FormatAmount(total)} {listing.currencyType}?";
            }
            if (confirmModal != null) confirmModal.SetActive(true);
        }

        public void ConfirmPurchase()
        {
            if (pendingItem == null) return;
            EconomyManager.Instance?.Purchases?.RequestPurchase(pendingItem, selectedQuantity);
            if (confirmModal != null) confirmModal.SetActive(false);
        }
    }
}
