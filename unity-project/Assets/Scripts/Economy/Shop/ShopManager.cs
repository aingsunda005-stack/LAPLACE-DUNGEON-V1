using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Shop
{
    public class ShopManager : MonoBehaviour
    {
        public static ShopManager Instance { get; private set; }

        [Header("Configured Merchant Shops")]
        [SerializeField] private List<ShopData> registeredShops = new List<ShopData>();

        private readonly Dictionary<string, int> remainingStockByListingId = new Dictionary<string, int>();

        public ShopData ActiveShop { get; private set; }
        public IReadOnlyList<ShopData> RegisteredShops => registeredShops;

        public event Action<ShopData> OnShopOpened;
        public event Action OnShopClosed;
        public event Action<string, int> OnShopStockUpdated;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            InitializeDefaultStocks();
        }

        private void InitializeDefaultStocks()
        {
            remainingStockByListingId.Clear();
            foreach (var shop in registeredShops)
            {
                if (shop == null) continue;
                foreach (var item in shop.listings)
                {
                    if (item != null)
                    {
                        remainingStockByListingId[item.shopItemId] = item.stockLimit;
                    }
                }
            }
        }

        public void OpenShop(ShopData shopData)
        {
            if (shopData == null || !shopData.isAvailable) return;
            ActiveShop = shopData;
            OnShopOpened?.Invoke(shopData);
        }

        public void CloseActiveShop()
        {
            ActiveShop = null;
            OnShopClosed?.Invoke();
        }

        public int GetRemainingStock(string shopItemId)
        {
            return remainingStockByListingId.TryGetValue(shopItemId, out int stock) ? stock : -1;
        }

        public void ApplyServerStockUpdate(string shopItemId, int remainingStock)
        {
            remainingStockByListingId[shopItemId] = remainingStock;
            OnShopStockUpdated?.Invoke(shopItemId, remainingStock);
        }

        public ShopItemData FindListingById(string shopItemId)
        {
            foreach (var shop in registeredShops)
            {
                if (shop == null) continue;
                foreach (var item in shop.listings)
                {
                    if (item != null && item.shopItemId == shopItemId)
                        return item;
                }
            }
            return null;
        }
    }
}
