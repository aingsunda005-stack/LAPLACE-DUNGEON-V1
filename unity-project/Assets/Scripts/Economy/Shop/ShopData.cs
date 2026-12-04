using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Economy.Shop
{
    public enum NPCMerchantType
    {
        GeneralMerchant = 0,
        WeaponMerchant = 1,
        ArmorMerchant = 2,
        AccessoryMerchant = 3,
        MaterialMerchant = 4,
        PremiumMerchant = 5
    }

    public enum ShopPlacementLocation
    {
        HubPlaza = 0,
        DungeonSafeRoom = 1
    }

    [CreateAssetMenu(fileName = "ShopData_Merchant", menuName = "Laplace/Economy/NPC Shop Data")]
    public class ShopData : ScriptableObject
    {
        [Header("NPC Identity")]
        public string npcId = "npc_general_elara";
        public string npcName = "Elara, Guild Quartermaster";
        public NPCMerchantType merchantType = NPCMerchantType.GeneralMerchant;
        public ShopPlacementLocation placement = ShopPlacementLocation.HubPlaza;
        public Sprite npcAvatar;
        public GameObject npcModelPrefab;

        [Header("Dialogue & Availability")]
        [TextArea(2, 4)]
        public string npcDialogue = "Stock up on Crimson Flasks before entering the dungeon.";
        public bool isAvailable = true;

        [Header("Shop Inventory")]
        public List<ShopItemData> listings = new List<ShopItemData>();
    }
}
