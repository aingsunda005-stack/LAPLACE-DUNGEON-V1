using UnityEngine;
using Laplace.Economy.Currency;
using Laplace.Inventory.Items;

namespace Laplace.Economy.Shop
{
    [CreateAssetMenu(fileName = "ShopItem_Entry", menuName = "Laplace/Economy/Shop Item Data")]
    public class ShopItemData : ScriptableObject
    {
        [Header("Binding")]
        public string shopItemId = "shop_gen_crimson_potion";
        public ItemDefinition linkedItemDefinition;
        public string itemId = "con_crimson_potion";
        public string displayName = "Crimson Vitality Flask";
        public int maxStack = 99;

        [Header("Pricing & Currency")]
        public CurrencyType currencyType = CurrencyType.Gold;
        [Min(1)] public int buyPrice = 60;
        [Min(0)] public int sellPrice = 25;
        public bool isSellable = true;

        [Header("Stock & Requirements")]
        [Tooltip("-1 indicates unlimited stock")]
        public int stockLimit = -1;
        [Min(1)] public int requiredLevel = 1;

        [Header("Cosmetic / Premium")]
        public bool isCosmeticSkin;
        public string skinId;
    }
}
