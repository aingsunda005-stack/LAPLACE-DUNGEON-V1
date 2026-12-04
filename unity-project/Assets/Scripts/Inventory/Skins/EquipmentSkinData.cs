using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Skins
{
    [CreateAssetMenu(fileName = "Skin_New", menuName = "Laplace/Inventory/Equipment Skin Data")]
    public sealed class EquipmentSkinData : ScriptableObject
    {
        public string skinId;
        public string skinName;
        public Sprite skinIcon;
        public GameObject skinModelPrefab;
        public EquipmentSlotType targetSlot = EquipmentSlotType.Weapon;
        public ItemRarity skinRarity = ItemRarity.Epic;
        [TextArea(2, 3)] public string description;
        public string unlockRequirement;
        [Min(0)] public int unlockCostGold;
    }
}
