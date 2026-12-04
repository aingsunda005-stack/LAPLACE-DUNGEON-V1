using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;
using Laplace.Level;

namespace Laplace.Economy.Shop
{
    public class PurchaseManager : MonoBehaviour
    {
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        public event Action<ShopItemData, int, long> OnPurchaseSucceeded;
        public event Action<string> OnPurchaseFailed;

        public async void RequestPurchase(ShopItemData listing, int quantity)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnPurchaseFailed?.Invoke("Economy session is not authenticated.");
                return;
            }

            int remainingStock = ShopManager.Instance != null
                ? ShopManager.Instance.GetRemainingStock(listing.shopItemId)
                : listing.stockLimit;
            int playerLevel = AccountLevelManager.Instance != null
                ? AccountLevelManager.Instance.CurrentLevel
                : 1;

            if (!EconomyValidator.ValidatePurchase(
                    economy.Currencies,
                    InventoryManager.Instance,
                    listing,
                    quantity,
                    remainingStock,
                    playerLevel,
                    out string failReason))
            {
                OnPurchaseFailed?.Invoke(failReason);
                return;
            }

            string txId = $"buy_{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{Guid.NewGuid().ToString("N").Substring(0, 6)}";
            await economyDatabase.ProcessServerPurchaseAsync(
                economy.ActiveUid,
                listing.shopItemId,
                quantity,
                txId,
                onSuccess: (result) =>
                {
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    if (result.remainingStock >= -1)
                    {
                        ShopManager.Instance?.ApplyServerStockUpdate(listing.shopItemId, result.remainingStock);
                    }
                    if (!listing.isCosmeticSkin)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(listing.itemId, quantity, 0);
                    }
                    transactionManager?.RecordCommittedTransaction(result.transaction);
                    OnPurchaseSucceeded?.Invoke(listing, quantity, result.totalCost);
                },
                onFailure: (err) => OnPurchaseFailed?.Invoke(err));
        }
    }
}
