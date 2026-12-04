using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Economy.Currency;

namespace Laplace.Economy.Core
{
    [Serializable]
    public struct ItemPriceConfig
    {
        public string itemId;
        public CurrencyType currencyType;
        public int buyPrice;
        public int sellPrice;
        public bool isSellable;
    }

    [CreateAssetMenu(fileName = "EconomyConfig_Master", menuName = "Laplace/Economy/Master Config")]
    public class EconomyConfig : ScriptableObject
    {
        [Header("Currency Definitions")]
        public CurrencyData goldCurrencyData;
        public CurrencyData diamondCurrencyData;

        [Header("Starter Defaults (Server Authoritative)")]
        [Min(0)] public long starterGold = 1850;
        [Min(0)] public long starterDiamond = 120;

        [Header("Global Price Rules")]
        [Range(0.1f, 1.0f)] public float defaultSellBackRatio = 0.45f;
        [Min(1)] public int upgradeBonusSellGoldPerLevel = 45;
        public int maxSingleTransactionQuantity = 99;
        public int minRequestsIntervalMs = 150;

        [Header("Configurable Item Price Table")]
        public List<ItemPriceConfig> priceOverrides = new List<ItemPriceConfig>();

        public bool TryGetPriceOverride(string itemId, out ItemPriceConfig config)
        {
            for (int i = 0; i < priceOverrides.Count; i++)
            {
                if (priceOverrides[i].itemId == itemId)
                {
                    config = priceOverrides[i];
                    return true;
                }
            }
            config = default;
            return false;
        }
    }
}
