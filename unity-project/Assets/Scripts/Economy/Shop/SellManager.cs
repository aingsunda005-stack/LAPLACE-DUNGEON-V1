using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Economy.Utilities;
using Laplace.Inventory.Core;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Shop
{
    public class SellManager : MonoBehaviour
    {
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        public event Action<ItemDefinition, int, long> OnSellSucceeded;
        public event Action<string> OnSellFailed;

        public int PreviewSellPricePerUnit(ItemInstance instance, ItemDefinition definition)
        {
            if (instance == null || definition == null) return 0;
            var config = EconomyManager.Instance != null ? EconomyManager.Instance.Config : null;
            return CurrencyCalculator.ComputeUnitSellGold(definition, instance.upgradeLevel, config);
        }

        public async void RequestSellItem(ItemInstance instance, ItemDefinition definition, int quantity)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnSellFailed?.Invoke("Economy session is not authenticated.");
                return;
            }

            int unitSell = PreviewSellPricePerUnit(instance, definition);
            if (!EconomyValidator.ValidateSellItem(
                    InventoryManager.Instance,
                    instance,
                    definition,
                    quantity,
                    unitSell,
                    out string failReason))
            {
                OnSellFailed?.Invoke(failReason);
                return;
            }

            string txId = $"sell_{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}_{Guid.NewGuid().ToString("N").Substring(0, 6)}";
            await economyDatabase.ProcessServerSellAsync(
                economy.ActiveUid,
                instance.instanceId,
                definition.itemId,
                quantity,
                txId,
                onSuccess: (result) =>
                {
                    InventoryManager.Instance?.RemoveValidatedServerItem(instance.instanceId, quantity);
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    transactionManager?.RecordCommittedTransaction(result.transaction);
                    OnSellSucceeded?.Invoke(definition, quantity, result.goldEarned);
                },
                onFailure: (err) => OnSellFailed?.Invoke(err));
        }
    }
}
