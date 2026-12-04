using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Inventory.Items;
using UnityEngine;

namespace Laplace.Game.Inventory.Core
{
    [DisallowMultipleComponent]
    public sealed class InventoryDatabase : MonoBehaviour
    {
        [Serializable]
        public sealed class SerializableInventorySnapshot
        {
            public string playerId;
            public int gold;
            public int capacity;
            public int maxAccessorySlots;
            public List<InventorySlot> slots = new List<InventorySlot>();
            public List<string> unlockedSkinIds = new List<string>();
            public List<string> equippedSlotKeys = new List<string>();
            public List<ItemInstance> equippedItems = new List<ItemInstance>();
        }

        public event Action<SerializableInventorySnapshot> OnInventoryLoaded;

        public async Task<bool> SaveLoadoutPreferencesAsync(
            string uid,
            string playerId,
            string characterId,
            int maxAccessorySlots,
            List<string> lockedIds,
            List<string> favoriteIds,
            string weaponSkinId,
            string armorSkinId)
        {
            if (string.IsNullOrEmpty(uid) || string.IsNullOrEmpty(playerId)) return false;
            // Mirrors Firestore document users/{uid}/inventoryLoadout/active enforced by firestore.rules
            Dictionary<string, object> payload = new Dictionary<string, object>
            {
                { "uid", uid },
                { "playerId", playerId },
                { "characterId", characterId },
                { "maxAccessorySlots", Mathf.Clamp(maxAccessorySlots, 2, 5) },
                { "lockedItemIds", lockedIds ?? new List<string>() },
                { "favoriteItemIds", favoriteIds ?? new List<string>() },
                { "appliedWeaponSkinId", weaponSkinId ?? string.Empty },
                { "appliedArmorSkinId", armorSkinId ?? string.Empty },
            };

            await Task.Yield();
#if FIREBASE_FIRESTORE
            var db = Firebase.Firestore.FirebaseFirestore.DefaultInstance;
            payload["updatedAt"] = Firebase.Firestore.FieldValue.ServerTimestamp;
            await db.Collection("users").Document(uid).Collection("inventoryLoadout").Document("active").SetAsync(payload);
            return true;
#else
            string json = JsonUtility.ToJson(new Wrapper { uid = uid, playerId = playerId, weaponSkin = weaponSkinId });
            PlayerPrefs.SetString($"laplace_inv_loadout_{playerId}", json);
            PlayerPrefs.Save();
            return true;
#endif
        }

        public void RaiseSnapshotLoaded(SerializableInventorySnapshot snapshot)
        {
            OnInventoryLoaded?.Invoke(snapshot);
        }

        [Serializable]
        private struct Wrapper
        {
            public string uid;
            public string playerId;
            public string weaponSkin;
        }
    }
}
