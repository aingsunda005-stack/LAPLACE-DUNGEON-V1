using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Environment;
using Laplace.Game.WorldSystem.Minimap;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Rooms
{
    /// <summary>
    /// Manages active Dungeon rooms, transitions when the player enters RoomTriggers,
    /// room lighting/fog crossfades, and dynamic streaming/activation of adjacent chambers.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RoomManager : MonoBehaviour
    {
        [SerializeField] private List<RoomController> sceneRooms = new List<RoomController>();
        [SerializeField] private DungeonLighting dungeonLighting;
        [SerializeField] private DungeonFog dungeonFog;
        [SerializeField] private MiniMapController miniMapController;
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private DungeonSaveManager saveManager;

        private readonly Dictionary<string, RoomController> _roomLookup = new Dictionary<string, RoomController>();
        private readonly HashSet<string> _discoveredRooms = new HashSet<string>();

        public RoomController CurrentRoom { get; private set; }
        public IReadOnlyCollection<string> DiscoveredRoomIds => _discoveredRooms;

        public event Action<RoomController> OnRoomEntered;
        public event Action<RoomController> OnRoomDiscovered;

        public void InitializeRooms(DungeonData dungeonData, DungeonProgressData progress)
        {
            _roomLookup.Clear();
            _discoveredRooms.Clear();

            if (sceneRooms.Count == 0)
            {
                sceneRooms.AddRange(FindObjectsOfType<RoomController>(true));
            }

            if (progress != null && progress.discoveredRoomIds != null)
            {
                foreach (string id in progress.discoveredRoomIds)
                {
                    if (!string.IsNullOrEmpty(id)) _discoveredRooms.Add(id);
                }
            }

            for (int i = 0; i < sceneRooms.Count; i++)
            {
                RoomController room = sceneRooms[i];
                if (room == null) continue;
                room.Initialize(this);
                _roomLookup[room.RoomId] = room;

                if (room.RoomType == RoomType.StartingRoom)
                {
                    _discoveredRooms.Add(room.RoomId);
                }
            }

            string initialRoomId = progress != null && !string.IsNullOrEmpty(progress.currentRoomId)
                ? progress.currentRoomId
                : (dungeonData != null ? dungeonData.startingRoomId : string.Empty);

            if (!string.IsNullOrEmpty(initialRoomId) && _roomLookup.TryGetValue(initialRoomId, out var startRoom))
            {
                EnterRoom(startRoom);
            }
        }

        public void NotifyPlayerEnteredRoom(RoomController room)
        {
            if (room == null || CurrentRoom == room) return;
            EnterRoom(room);
        }

        public Vector3 GetCheckpointWorldPosition(string checkpointId)
        {
            for (int i = 0; i < sceneRooms.Count; i++)
            {
                RoomController r = sceneRooms[i];
                if (r != null && r.CheckpointId == checkpointId && r.CheckpointTransform != null)
                {
                    return r.CheckpointTransform.position;
                }
            }

            if (CurrentRoom != null && CurrentRoom.EntrancePoint != null)
            {
                return CurrentRoom.EntrancePoint.position;
            }

            return Vector3.zero;
        }

        public bool IsRoomDiscovered(string roomId) => _discoveredRooms.Contains(roomId);

        private void EnterRoom(RoomController room)
        {
            if (CurrentRoom != null)
            {
                CurrentRoom.OnPlayerExitRoom();
            }

            CurrentRoom = room;
            CurrentRoom.OnPlayerEnterRoom();

            bool newlyDiscovered = _discoveredRooms.Add(room.RoomId);
            if (newlyDiscovered)
            {
                OnRoomDiscovered?.Invoke(room);
            }

            dungeonLighting?.ApplyAreaPreset(room.LightingPreset);
            dungeonFog?.SetAreaFog(room.OverrideFogColor, room.OverrideFogDensity, room.OverrideFog);
            fogOfWarController?.RevealRoom(room.RoomId);
            miniMapController?.SetCurrentRoom(room.RoomId);
            saveManager?.RecordRoomEntry(room.RoomId, newlyDiscovered);

            OnRoomEntered?.Invoke(room);
        }
    }
}
