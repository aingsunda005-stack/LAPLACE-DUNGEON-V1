using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Items;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class InventoryUIController : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private TMP_InputField searchInput;
        [SerializeField] private TMP_Dropdown categoryFilterDropdown;
        [SerializeField] private TMP_Dropdown sortDropdown;
        [SerializeField] private TMP_Text capacityLabel;
        [SerializeField] private TMP_Text goldLabel;
        [SerializeField] private Transform gridContentRoot;
        [SerializeField] private GameObject slotButtonPrefab;
        [SerializeField] private ItemDetailUI detailPanel;

        private readonly List<GameObject> _slotPool = new List<GameObject>(64);
        private ItemCategory? _selectedCategory;

        private void OnEnable()
        {
            if (InventoryManager.HasInstance)
            {
                InventoryManager.Instance.OnInventoryChanged += RefreshGrid;
            }
            RefreshGrid();
        }

        private void OnDisable()
        {
            if (InventoryManager.HasInstance)
            {
                InventoryManager.Instance.OnInventoryChanged -= RefreshGrid;
            }
        }

        public void SetCategoryFilter(int categoryIndex)
        {
            _selectedCategory = categoryIndex < 0 ? null : (ItemCategory)categoryIndex;
            RefreshGrid();
        }

        public void OnClickSort(int sortOrderIndex)
        {
            if (!InventoryManager.HasInstance) return;
            InventoryManager.Instance.SortInventory((InventorySortOrder)sortOrderIndex);
        }

        public void OnClickExpandCapacity()
        {
            if (InventoryManager.HasInstance) InventoryManager.Instance.TryExpandCapacity(8);
        }

        public void RefreshGrid()
        {
            if (!InventoryManager.HasInstance || gridContentRoot == null) return;
            InventoryManager inv = InventoryManager.Instance;
            List<InventorySlot> visible = inv.FilterAndSearch(_selectedCategory, searchInput != null ? searchInput.text : string.Empty);

            if (capacityLabel != null) capacityLabel.text = $"{visible.Count} / {inv.Capacity} Slots";
            if (goldLabel != null) goldLabel.text = $"{inv.Gold:N0} G";

            // Object-pooled slot reuse for Android 60 FPS scrolling
            while (_slotPool.Count < visible.Count && slotButtonPrefab != null)
            {
                _slotPool.Add(Instantiate(slotButtonPrefab, gridContentRoot));
            }

            for (int i = 0; i < _slotPool.Count; i++)
            {
                bool active = i < visible.Count;
                _slotPool[i].SetActive(active);
                if (!active) continue;

                InventorySlot slot = visible[i];
                ItemData def = inv.Catalog.GetById(slot.item.itemId);
                Button btn = _slotPool[i].GetComponent<Button>();
                if (btn != null)
                {
                    btn.onClick.RemoveAllListeners();
                    btn.onClick.AddListener(() => detailPanel?.BindItem(slot.item, def));
                }
            }
        }
    }
}
