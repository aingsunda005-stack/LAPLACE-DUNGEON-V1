using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class ShopOfferRecord
    {
        public string offerId;
        public string title;
        public InventoryCategory category;
        public string pricePlaceholderLabel;
        public string description;
    }

    [DisallowMultipleComponent]
    public sealed class ShopUIManager : MonoBehaviour
    {
        [SerializeField] private List<ShopOfferRecord> showcaseOffers = new List<ShopOfferRecord>();
        [SerializeField] private Text previewTitleText;
        [SerializeField] private Text previewPricePlaceholderText;
        [SerializeField] private Text previewDescriptionText;
        [SerializeField] private Text purchaseNoticeText;
        [SerializeField] private Button purchasePreviewButton;

        public ShopOfferRecord SelectedOffer { get; private set; }

        private void Awake()
        {
            if (purchasePreviewButton != null)
            {
                purchasePreviewButton.onClick.AddListener(HandlePurchaseButtonPreview);
            }
        }

        public void SelectOffer(string offerId)
        {
            SelectedOffer = showcaseOffers.Find(o => o.offerId == offerId);
            if (SelectedOffer == null) return;

            if (previewTitleText != null) previewTitleText.text = SelectedOffer.title;
            if (previewPricePlaceholderText != null) previewPricePlaceholderText.text = SelectedOffer.pricePlaceholderLabel;
            if (previewDescriptionText != null) previewDescriptionText.text = SelectedOffer.description;
            if (purchaseNoticeText != null) purchaseNoticeText.text = string.Empty;
        }

        private void HandlePurchaseButtonPreview()
        {
            if (purchaseNoticeText != null)
            {
                purchaseNoticeText.text = "Navigasi Shop siap. Sistem transaksi pembayaran server-side belum diaktifkan pada Tahap 3.";
            }
        }
    }
}
