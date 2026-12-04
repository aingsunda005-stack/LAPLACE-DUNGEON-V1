using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Transactions;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Rewards
{
    public interface IQuestCompletionProvider
    {
        bool IsQuestCompletedOnServer(string questId);
        bool IsQuestRewardAlreadyClaimed(string questId);
    }

    public class QuestRewardManager : MonoBehaviour
    {
        [SerializeField] private RewardData questRewardCatalog;
        [SerializeField] private EconomyDatabase economyDatabase;
        [SerializeField] private TransactionManager transactionManager;

        private IQuestCompletionProvider completionProvider;

        public event Action<string, QuestRewardEntry> OnQuestRewardClaimed;
        public event Action<string> OnQuestRewardRejected;

        public void RegisterQuestCompletionProvider(IQuestCompletionProvider provider)
        {
            completionProvider = provider;
        }

        public async void ClaimQuestReward(string questId)
        {
            var economy = EconomyManager.Instance;
            if (economy == null || !economy.IsReady)
            {
                OnQuestRewardRejected?.Invoke("Economy session is not ready.");
                return;
            }

            if (completionProvider == null || !completionProvider.IsQuestCompletedOnServer(questId))
            {
                OnQuestRewardRejected?.Invoke(
                    "Quest completion not verified by IQuestCompletionProvider. Cannot grant reward for uncompleted quest.");
                return;
            }

            if (completionProvider.IsQuestRewardAlreadyClaimed(questId))
            {
                OnQuestRewardRejected?.Invoke("Quest reward has already been claimed.");
                return;
            }

            await economyDatabase.ClaimQuestRewardAsync(
                economy.ActiveUid,
                questId,
                onSuccess: (result) =>
                {
                    economy.Currencies.ApplyServerBalances(result.newGoldBalance, result.newDiamondBalance);
                    if (!string.IsNullOrEmpty(result.questEntry.itemId) && result.questEntry.itemQuantity > 0)
                    {
                        InventoryManager.Instance?.AddValidatedServerItem(
                            result.questEntry.itemId, result.questEntry.itemQuantity, 0);
                    }
                    if (result.transaction != null)
                    {
                        transactionManager?.RecordCommittedTransaction(result.transaction);
                    }
                    OnQuestRewardClaimed?.Invoke(questId, result.questEntry);
                },
                onFailure: (err) => OnQuestRewardRejected?.Invoke(err));
        }
    }
}
