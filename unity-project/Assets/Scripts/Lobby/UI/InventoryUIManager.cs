using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    public enum InventoryCategory
    {
        All = 0,
        Outfits = 1,
        Weapons = 2,
        Backpacks = 3,
        Emotes = 4
    }

    [Serializable]
    public sealed class InventoryItemRecord
    {
        public string itemId;
        public string itemName;
        public InventoryCategory category;
        public string rarityLabel;
        public string description;
    }

    [DisallowMultipleComponent]
    public sealed class InventoryUIManager : MonoBehaviour
    {
        [SerializeField] private List<InventoryItemRecord> items = new List<InventoryItemRecord>();
        [SerializeField] private GameObject emptyStatePanel;
        [SerializeField] private Text detailTitleText;
        [SerializeField] private Text detailCategoryText;
        [SerializeField] private Text detailDescriptionText;

        public InventoryCategory ActiveCategory { get; private set; } = InventoryCategory.All;
        public InventoryItemRecord SelectedItem { get; private set; }

        public List<InventoryItemRecord> GetFilteredItems()
        {
            if (ActiveCategory == InventoryCategory.All) return new List<InventoryItemRecord>(items);
            return items.FindAll(i => i.category == ActiveCategory);
        }

        public void SetCategory(int categoryIndex)
        {
            ActiveCategory = Enum.IsDefined(typeof(InventoryCategory), categoryIndex)
                ? (InventoryCategory)categoryIndex
                : InventoryCategory.All;
            RefreshView();
        }

        public void SelectItem(string itemId)
        {
            SelectedItem = items.Find(i => i.itemId == itemId);
            RefreshView();
        }

        public void RefreshView()
        {
            List<InventoryItemRecord> filtered = GetFilteredItems();
            if (emptyStatePanel != null)
            {
                emptyStatePanel.SetActive(filtered.Count == 0);
            }

            if (SelectedItem != null)
            {
                if (detailTitleText != null) detailTitleText.text = SelectedItem.itemName;
                if (detailCategoryText != null) detailCategoryText.text = $"{SelectedItem.category} · {SelectedItem.rarityLabel}";
                if (detailDescriptionText != null) detailDescriptionText.text = SelectedItem.description;
            }
        }
    }
}
