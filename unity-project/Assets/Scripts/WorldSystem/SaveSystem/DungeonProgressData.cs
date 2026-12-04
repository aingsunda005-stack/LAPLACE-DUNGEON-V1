using System;
using System.Collections.Generic;

namespace Laplace.Game.WorldSystem.SaveSystem
{
    /// <summary>
    /// Serializable dungeon save state matching the Cloud Firestore DungeonProgress blueprint.
    /// </summary>
    [Serializable]
    public sealed class DungeonProgressData
    {
        public string dungeonId;
        public string currentRoomId;
        public string lastCheckpointId;
        public List<string> discoveredRoomIds = new List<string>();
        public List<string> openedChestIds = new List<string>();
        public List<string> discoveredSecretRoomIds = new List<string>();
        public List<string> unlockedDoorIds = new List<string>();
        public int collectedKeys;
        public bool completed;
        public string updatedAtUtc;

        public DungeonProgressData(string dungeonId, string startRoomId, string checkpointId)
        {
            this.dungeonId = dungeonId;
            currentRoomId = startRoomId;
            lastCheckpointId = checkpointId;
            if (!string.IsNullOrEmpty(startRoomId))
            {
                discoveredRoomIds.Add(startRoomId);
            }
            updatedAtUtc = DateTime.UtcNow.ToString("o");
        }
    }
}
