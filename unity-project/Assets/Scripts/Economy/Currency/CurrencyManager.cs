using System;
using UnityEngine;
using Laplace.Economy.Core;
using Laplace.Inventory.Core;

namespace Laplace.Economy.Currency
{
    public class CurrencyManager : MonoBehaviour
    {
        [SerializeField] private CurrencyData goldConfig;
        [SerializeField] private CurrencyData diamondConfig;
        [SerializeField] private CurrencyStorage currencyStorage;
        [SerializeField] private CurrencyNetworkSync networkSync;

        public long GoldBalance { get; private set; }
        public long DiamondBalance { get; private set; }

        public event Action<CurrencyType, long, long> OnBalanceChanged; // type, prev, current

        public long GetBalance(CurrencyType type)
        {
            return type == CurrencyType.Gold ? GoldBalance : DiamondBalance;
        }

        public long GetMaxBalance(CurrencyType type)
        {
            if (type == CurrencyType.Gold)
                return goldConfig != null ? goldConfig.maxBalance : 99_999_999L;
            return diamondConfig != null ? diamondConfig.maxBalance : 9_999_999L;
        }

        public bool HasSufficientBalance(CurrencyType type, long amount)
        {
            return amount >= 0 && GetBalance(type) >= amount;
        }

        /// <summary>
        /// Applies authoritative balances received from Firebase / NGO Dedicated Server.
        /// Clients cannot fabricate currency directly.
        /// </summary>
        public void ApplyServerBalances(long gold, long diamond)
        {
            long prevGold = GoldBalance;
            long prevDia = DiamondBalance;

            GoldBalance = Math.Clamp(gold, 0L, GetMaxBalance(CurrencyType.Gold));
            DiamondBalance = Math.Clamp(diamond, 0L, GetMaxBalance(CurrencyType.Diamond));

            currencyStorage?.CacheServerSnapshot(GoldBalance, DiamondBalance);

            if (InventoryManager.Instance != null)
            {
                InventoryManager.Instance.SyncGoldFromServer((int)Math.Min(int.MaxValue, GoldBalance));
            }

            if (prevGold != GoldBalance)
                OnBalanceChanged?.Invoke(CurrencyType.Gold, prevGold, GoldBalance);
            if (prevDia != DiamondBalance)
                OnBalanceChanged?.Invoke(CurrencyType.Diamond, prevDia, DiamondBalance);
        }

        public void ResetSessionBalances()
        {
            long prevGold = GoldBalance;
            long prevDia = DiamondBalance;
            GoldBalance = 0;
            DiamondBalance = 0;
            currencyStorage?.ClearLocalCache();
            OnBalanceChanged?.Invoke(CurrencyType.Gold, prevGold, 0);
            OnBalanceChanged?.Invoke(CurrencyType.Diamond, prevDia, 0);
        }

        public void RequestServerBalanceSync()
        {
            networkSync?.RequestServerSyncRpc();
        }
    }
}
