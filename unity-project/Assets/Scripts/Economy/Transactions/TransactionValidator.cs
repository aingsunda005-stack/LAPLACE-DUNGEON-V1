namespace Laplace.Economy.Transactions
{
    public static class TransactionValidator
    {
        public static bool IsWellFormed(TransactionData tx)
        {
            if (tx == null) return false;
            if (string.IsNullOrWhiteSpace(tx.transactionId)) return false;
            if (tx.previousBalance < 0 || tx.newBalance < 0) return false;
            if (tx.previousBalance + tx.amount != tx.newBalance) return false;
            if (tx.quantity < 0) return false;
            return true;
        }
    }
}
