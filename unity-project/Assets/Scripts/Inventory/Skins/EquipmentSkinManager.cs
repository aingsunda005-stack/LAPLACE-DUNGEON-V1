using System;
using System.Collections.Generic;
using Laplace.Game.Inventory.Core;
using Laplace.Game.Inventory.Equipment;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Skins
{
    [DisallowMultipleComponent]
    public sealed class EquipmentSkinManager : MonoBehaviour
    {
        [SerializeField] private List<EquipmentSkinData> skinCatalog = new List<EquipmentSkinData>();

        private readonly HashSet<string> _ownedSkinIds = new HashSet<string>();
        private readonly Dictionary<EquipmentSlotType, string> _appliedSkinBySlot = new Dictionary<EquipmentSlotType, string>();

        public event Action<EquipmentSlotType, string> OnSkinApplied;

        public IReadOnlyCollection<string> OwnedSkinIds => _ownedSkinIds;
        public IReadOnlyList<EquipmentSkinData> AllSkins => skinCatalog;

        public void UnlockSkin(string skinId)
        {
            if (!string.IsNullOrEmpty(skinId)) _ownedSkinIds.Add(skinId);
        }

        public bool ApplySkin(string skinId)
        {
            EquipmentSkinData skin = FindSkin(skinId);
            if (skin == null || !_ownedSkinIds.Contains(skinId)) return false;
            _appliedSkinBySlot[skin.targetSlot] = skinId;

            if (EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance eq = EquipmentManager.Instance.GetEquipped(skin.targetSlot);
                if (eq != null)
                {
                    ItemData def = InventoryManager.Instance.Catalog.GetById(eq.itemId);
                    EquipmentManager.Instance.ApplyVisualAttachment(skin.targetSlot, eq, def, skin.skinModelPrefab);
                }
            }

            // Strictly cosmetic: never calls RecalculateStage4CharacterModifiers or alters ItemStatBlock
            OnSkinApplied?.Invoke(skin.targetSlot, skinId);
            return true;
        }

        public void RemoveSkin(EquipmentSlotType slot)
        {
            _appliedSkinBySlot.Remove(slot);
            if (EquipmentManager.HasInstance && InventoryManager.HasInstance)
            {
                ItemInstance eq = EquipmentManager.Instance.GetEquipped(slot);
                if (eq != null)
                {
                    ItemData def = InventoryManager.Instance.Catalog.GetById(eq.itemId);
                    EquipmentManager.Instance.ApplyVisualAttachment(slot, eq, def, null);
                }
            }
            OnSkinApplied?.Invoke(slot, string.Empty);
        }

        private EquipmentSkinData FindSkin(string skinId)
        {
            for (int i = 0; i < skinCatalog.Count; i++)
            {
                if (skinCatalog[i] != null && skinCatalog[i].skinId == skinId) return skinCatalog[i];
            }
            return null;
        }
    }
}
