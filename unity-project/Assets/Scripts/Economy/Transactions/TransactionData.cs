using System;
using Laplace.Economy.Currency;

namespace Laplace.Economy.Transactions
{
    public enum EconomyTransactionType
    {
        Buy = 0,
        Sell = 1,
        TreasureReward = 2,
        DailyReward = 3,
        QuestReward = 4,
        DungeonReward = 5,
        CurrencyAdjustment = 6
    }

    public enum TransactionStatus
    {
        Pending = 0,
        Committed = 1,
        Rejected = 2
    }

    [Serializable]
    public class TransactionData
    {
        public string transactionId;
        public string playerId;
        public EconomyTransactionType transactionType;
        public CurrencyType currencyType;
        public long amount;
        public long previousBalance;
        public long newBalance;
        public string itemId;
        public string itemName;
        public int quantity;
        public long timestampUtcMs;
        public TransactionStatus status;
        public string sourceTag;
        public string note;
    }
}
