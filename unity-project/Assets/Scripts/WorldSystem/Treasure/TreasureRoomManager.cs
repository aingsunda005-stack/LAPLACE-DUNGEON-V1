using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Treasure
{
    /// <summary>
    /// Coordinates all TreasureChest instances inside a Treasure Room and syncs looted states from DungeonSaveManager.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TreasureRoomManager : MonoBehaviour
    {
        [SerializeField] private List<TreasureChest> roomChests = new List<TreasureChest>();
        [SerializeField] private Light sanctuaryGoldLight;

        private void Awake()
        {
            if (roomChests.Count == 0)
            {
                roomChests.AddRange(GetComponentsInChildren<TreasureChest>(true));
            }
        }

        public void SyncWithSave(DungeonSaveManager saveManager)
        {
            bool anyRemaining = false;
            for (int i = 0; i < roomChests.Count; i++)
            {
                TreasureChest chest = roomChests[i];
                if (chest == null) continue;
                bool opened = saveManager != null && saveManager.HasOpenedChest(chest.ChestId);
                chest.RestoreOpenedState(opened);
                if (!opened) anyRemaining = true;
            }

            if (sanctuaryGoldLight != null)
            {
                sanctuaryGoldLight.intensity = anyRemaining ? 3.2f : 1.5f;
            }
        }
    }
}
