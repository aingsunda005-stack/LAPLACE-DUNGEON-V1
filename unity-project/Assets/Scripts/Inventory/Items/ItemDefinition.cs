using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Inventory.Items
{
    [CreateAssetMenu(fileName = "ItemDefinitionCatalog", menuName = "Laplace/Inventory/Item Definition Catalog")]
    public sealed class ItemDefinition : ScriptableObject
    {
        [SerializeField] private ItemRarityData rarityTable;
        [SerializeField] private List<ItemData> registeredItems = new List<ItemData>();

        private Dictionary<string, ItemData> _lookup;

        public ItemRarityData RarityTable => rarityTable;
        public IReadOnlyList<ItemData> AllItems => registeredItems;

        public void BuildIndex()
        {
            _lookup = new Dictionary<string, ItemData>(registeredItems.Count);
            for (int i = 0; i < registeredItems.Count; i++)
            {
                ItemData item = registeredItems[i];
                if (item != null && !string.IsNullOrEmpty(item.itemId))
                {
                    _lookup[item.itemId] = item;
                }
            }
        }

        public ItemData GetById(string itemId)
        {
            if (_lookup == null) BuildIndex();
            return !string.IsNullOrEmpty(itemId) && _lookup.TryGetValue(itemId, out ItemData found) ? found : null;
        }
    }
}
