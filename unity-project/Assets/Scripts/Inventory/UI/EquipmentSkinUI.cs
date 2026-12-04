using Laplace.Game.Inventory.Items;
using Laplace.Game.Inventory.Skins;
using TMPro;
using UnityEngine;

namespace Laplace.Game.Inventory.UI
{
    [DisallowMultipleComponent]
    public sealed class EquipmentSkinUI : MonoBehaviour
    {
        [SerializeField] private EquipmentSkinManager skinManager;
        [SerializeField] private TMP_Text activeSkinNoticeText;

        public void OnClickApplySkin(string skinId)
        {
            if (skinManager == null) return;
            if (skinManager.ApplySkin(skinId) && activeSkinNoticeText != null)
            {
                activeSkinNoticeText.text = $"Applied Skin: {skinId} (Appearance only)";
            }
        }

        public void OnClickRemoveSkin(int slotIndex)
        {
            skinManager?.RemoveSkin((EquipmentSlotType)slotIndex);
            if (activeSkinNoticeText != null) activeSkinNoticeText.text = "Reverted to default equipment visual.";
        }
    }
}
