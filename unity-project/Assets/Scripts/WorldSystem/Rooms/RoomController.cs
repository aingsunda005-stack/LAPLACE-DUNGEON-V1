using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Rooms
{
    public enum AreaLightingPreset
    {
        CryptStandard,
        TreasureGold,
        BossArenaRed,
        LavaChamberWarm,
        SecretArcaneViolet,
        SafeSanctuaryBlue,
        ExitMoonlight
    }

    /// <summary>
    /// Attached to modular Room Prefabs. Holds room metadata, entrance/exit markers,
    /// room lighting group, checkpoint anchor, and connected neighbour IDs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RoomController : MonoBehaviour
    {
        [Header("Room Identification")]
        [SerializeField] private string roomId = "room_start";
        [SerializeField] private string roomDisplayName = "Hall of Awakening";
        [SerializeField] private RoomType roomType = RoomType.StartingRoom;
        [SerializeField] private List<string> connectedRoomIds = new List<string>();

        [Header("Anchors & Checkpoints")]
        [SerializeField] private Transform entrancePoint;
        [SerializeField] private Transform exitPoint;
        [SerializeField] private string checkpointId = "cp_start";
        [SerializeField] private Transform checkpointTransform;

        [Header("Lighting & Fog")]
        [SerializeField] private AreaLightingPreset lightingPreset = AreaLightingPreset.CryptStandard;
        [SerializeField] private GameObject localLightingGroup;
        [SerializeField] private bool overrideFog;
        [SerializeField] private Color overrideFogColor = new Color(0.05f, 0.04f, 0.08f, 1f);
        [SerializeField] private float overrideFogDensity = 0.032f;

        private RoomManager _roomManager;

        public string RoomId => roomId;
        public string RoomDisplayName => roomDisplayName;
        public RoomType RoomType => roomType;
        public IReadOnlyList<string> ConnectedRoomIds => connectedRoomIds;
        public Transform EntrancePoint => entrancePoint != null ? entrancePoint : transform;
        public Transform ExitPoint => exitPoint != null ? exitPoint : transform;
        public string CheckpointId => checkpointId;
        public Transform CheckpointTransform => checkpointTransform != null ? checkpointTransform : EntrancePoint;
        public AreaLightingPreset LightingPreset => lightingPreset;
        public bool OverrideFog => overrideFog;
        public Color OverrideFogColor => overrideFogColor;
        public float OverrideFogDensity => overrideFogDensity;

        public void Initialize(RoomManager manager)
        {
            _roomManager = manager;
        }

        public void OnPlayerEnterRoom()
        {
            if (localLightingGroup != null)
            {
                localLightingGroup.SetActive(true);
            }

            if (roomType == RoomType.SafeRoom && WorldManager.HasInstance && !string.IsNullOrEmpty(checkpointId))
            {
                var dm = FindObjectOfType<DungeonManager>();
                dm?.ActivateCheckpoint(checkpointId);
            }
        }

        public void OnPlayerExitRoom()
        {
            // Keep lighting enabled if adjacent corridor remains visible; hook for LOD/culling budgets on low-end Android
        }

        public void HandleTriggerEntered()
        {
            _roomManager?.NotifyPlayerEnteredRoom(this);
        }
    }
}
