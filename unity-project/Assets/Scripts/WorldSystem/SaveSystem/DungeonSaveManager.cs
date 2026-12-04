using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.SaveSystem
{
    /// <summary>
    /// Saves and restores Stage 5 dungeon state locally (PlayerPrefs JSON) and emits sync hooks
    /// to Stage 2 FirestoreManager at users/{uid}/dungeonProgress/{dungeonId}.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonSaveManager : MonoBehaviour
    {
        private const string PrefPrefix = "laplace_dungeon_progress_v1_";

        public DungeonProgressData CurrentProgress { get; private set; } = new DungeonProgressData("crimson_crypt", "room_start", "cp_start");

        public event Action<DungeonProgressData> OnProgressSaved;

        public DungeonProgressData LoadOrCreateProgress(string dungeonId, string defaultRoomId, string defaultCheckpointId)
        {
            string key = PrefPrefix + dungeonId;
            if (PlayerPrefs.HasKey(key))
            {
                string json = PlayerPrefs.GetString(key, string.Empty);
                if (!string.IsNullOrEmpty(json))
                {
                    DungeonProgressData loaded = JsonUtility.FromJson<DungeonProgressData>(json);
                    if (loaded != null && loaded.dungeonId == dungeonId)
                    {
                        CurrentProgress = loaded;
                        return CurrentProgress;
                    }
                }
            }

            CurrentProgress = new DungeonProgressData(dungeonId, defaultRoomId, defaultCheckpointId);
            SaveNow();
            return CurrentProgress;
        }

        public bool HasOpenedChest(string chestId) => CurrentProgress.openedChestIds.Contains(chestId);

        public void RecordRoomEntry(string roomId, bool newlyDiscovered)
        {
            CurrentProgress.currentRoomId = roomId;
            if (newlyDiscovered && !CurrentProgress.discoveredRoomIds.Contains(roomId))
            {
                CurrentProgress.discoveredRoomIds.Add(roomId);
            }
            SaveNow();
        }

        public void RecordChestOpened(string chestId)
        {
            if (string.IsNullOrEmpty(chestId) || CurrentProgress.openedChestIds.Contains(chestId)) return;
            CurrentProgress.openedChestIds.Add(chestId);
            SaveNow();
        }

        public void RecordDoorUnlocked(string doorId)
        {
            if (string.IsNullOrEmpty(doorId) || CurrentProgress.unlockedDoorIds.Contains(doorId)) return;
            CurrentProgress.unlockedDoorIds.Add(doorId);
            SaveNow();
        }

        public void RecordSecretRoomDiscovered(string roomId)
        {
            if (string.IsNullOrEmpty(roomId) || CurrentProgress.discoveredSecretRoomIds.Contains(roomId)) return;
            CurrentProgress.discoveredSecretRoomIds.Add(roomId);
            SaveNow();
        }

        public void SetCheckpoint(string checkpointId)
        {
            CurrentProgress.lastCheckpointId = checkpointId;
            SaveNow();
        }

        public void SetCollectedKeys(int keys)
        {
            CurrentProgress.collectedKeys = Mathf.Clamp(keys, 0, 16);
            SaveNow();
        }

        public void MarkDungeonCompleted()
        {
            CurrentProgress.completed = true;
            SaveNow();
        }

        public void ResetProgress(string defaultRoomId, string defaultCheckpointId)
        {
            string id = CurrentProgress.dungeonId;
            CurrentProgress = new DungeonProgressData(id, defaultRoomId, defaultCheckpointId);
            SaveNow();
        }

        public void SaveNow()
        {
            CurrentProgress.updatedAtUtc = DateTime.UtcNow.ToString("o");
            string key = PrefPrefix + CurrentProgress.dungeonId;
            PlayerPrefs.SetString(key, JsonUtility.ToJson(CurrentProgress));
            PlayerPrefs.Save();
            OnProgressSaved?.Invoke(CurrentProgress);
        }
    }
}
