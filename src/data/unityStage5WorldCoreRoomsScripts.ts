import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE5_CORE_SCRIPT_GUIDS = {
  WorldManager: '5a500000000000000000000000000001',
  DungeonManager: '5a500000000000000000000000000002',
  DungeonData: '5a500000000000000000000000000003',
  RoomManager: '5a500000000000000000000000000004',
  RoomController: '5a500000000000000000000000000005',
  RoomTrigger: '5a500000000000000000000000000006',
  CorridorController: '5a500000000000000000000000000007',
  DoorController: '5a500000000000000000000000000008',
  DoorInteraction: '5a500000000000000000000000000009',
  TreasureChest: '5a500000000000000000000000000010',
  TreasureRoomManager: '5a500000000000000000000000000011',
  TreasureReward: '5a500000000000000000000000000012',
  TrapController: '5a500000000000000000000000000013',
  TrapTrigger: '5a500000000000000000000000000014',
  TrapDamage: '5a500000000000000000000000000015',
} as const;

export const UNITY_STAGE5_WORLD_CORE_ROOMS_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // CORE
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Core/WorldManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.WorldManager,
    summary: 'Top-level Fantasy Dungeon coordinator bridging Stage 4 CharacterManager, active DungeonManager, SaveSystem, and MiniMap.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.Utilities;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.WorldSystem.Rooms;
using Laplace.Game.WorldSystem.Environment;
using Laplace.Game.WorldSystem.Minimap;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Core
{
    /// <summary>
    /// Root World & Dungeon orchestrator for Stage 5. Initializes the active dungeon blueprint,
    /// spawns the Stage 4 selected RPG character prefab at the Starting Room / last checkpoint,
    /// and coordinates room state, atmosphere, minimap, and save persistence.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class WorldManager : PersistentSingleton<WorldManager>
    {
        [Header("Available Dungeons")]
        [SerializeField] private List<DungeonData> dungeonCatalog = new List<DungeonData>();
        [SerializeField] private string defaultDungeonId = "crimson_crypt";

        [Header("Scene Subsystems")]
        [SerializeField] private DungeonManager dungeonManager;
        [SerializeField] private RoomManager roomManager;
        [SerializeField] private DungeonEnvironment dungeonEnvironment;
        [SerializeField] private MiniMapController miniMapController;
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private DungeonSaveManager saveManager;

        public DungeonData ActiveDungeonData { get; private set; }
        public Transform ActivePlayerTransform { get; private set; }
        public int CollectedDungeonKeys { get; private set; }

        public event Action<DungeonData> OnWorldDungeonReady;
        public event Action<int> OnDungeonKeyCountChanged;
        public event Action<string> OnWorldEventBanner;

        protected override void Awake()
        {
            base.Awake();
            ResolveReferences();
        }

        private void Start()
        {
            if (ActiveDungeonData == null && !string.IsNullOrEmpty(defaultDungeonId))
            {
                InitializeWorld(defaultDungeonId);
            }
        }

        public void InitializeWorld(string dungeonId)
        {
            ResolveReferences();
            ActiveDungeonData = FindDungeonData(dungeonId);
            if (ActiveDungeonData == null)
            {
                Debug.LogError($"[WorldManager] DungeonData '{dungeonId}' not found in catalog.");
                return;
            }

            DungeonProgressData progress = saveManager != null
                ? saveManager.LoadOrCreateProgress(ActiveDungeonData.dungeonId, ActiveDungeonData.startingRoomId, ActiveDungeonData.defaultCheckpointId)
                : new DungeonProgressData(ActiveDungeonData.dungeonId, ActiveDungeonData.startingRoomId, ActiveDungeonData.defaultCheckpointId);

            CollectedDungeonKeys = progress.collectedKeys;
            dungeonManager?.InitializeDungeon(ActiveDungeonData, progress);
            roomManager?.InitializeRooms(ActiveDungeonData, progress);
            dungeonEnvironment?.ApplyDungeonTheme(ActiveDungeonData);
            fogOfWarController?.InitializeFog(ActiveDungeonData, progress);
            miniMapController?.InitializeMiniMap(ActiveDungeonData, progress);

            AttachOrSpawnActivePlayer(progress.lastCheckpointId);

            OnDungeonKeyCountChanged?.Invoke(CollectedDungeonKeys);
            OnWorldDungeonReady?.Invoke(ActiveDungeonData);
            RaiseWorldBanner($"Entered {ActiveDungeonData.dungeonName}");
        }

        public void GrantDungeonKey(int amount = 1)
        {
            if (amount <= 0) return;
            CollectedDungeonKeys = Mathf.Clamp(CollectedDungeonKeys + amount, 0, 16);
            saveManager?.SetCollectedKeys(CollectedDungeonKeys);
            OnDungeonKeyCountChanged?.Invoke(CollectedDungeonKeys);
            RaiseWorldBanner($"Acquired Dungeon Key (Total: {CollectedDungeonKeys})");
        }

        public bool TryConsumeDungeonKey()
        {
            if (CollectedDungeonKeys <= 0) return false;
            CollectedDungeonKeys--;
            saveManager?.SetCollectedKeys(CollectedDungeonKeys);
            OnDungeonKeyCountChanged?.Invoke(CollectedDungeonKeys);
            return true;
        }

        public void RaiseWorldBanner(string message)
        {
            if (!string.IsNullOrEmpty(message))
            {
                OnWorldEventBanner?.Invoke(message);
            }
        }

        public void RespawnPlayerAtCheckpoint()
        {
            if (ActivePlayerTransform == null || roomManager == null) return;
            string cpId = saveManager != null ? saveManager.CurrentProgress.lastCheckpointId : ActiveDungeonData?.defaultCheckpointId;
            Vector3 spawnPos = roomManager.GetCheckpointWorldPosition(cpId);
            ActivePlayerTransform.position = spawnPos;

            var charCtrl = ActivePlayerTransform.GetComponent<CharacterController>();
            if (charCtrl != null)
            {
                charCtrl.BindCharacterData(charCtrl.CharacterData, false, charCtrl.RuntimeData.currentLevel);
            }

            RaiseWorldBanner("Respawned at Safe Checkpoint");
        }

        private void AttachOrSpawnActivePlayer(string checkpointId)
        {
            Vector3 spawnPos = roomManager != null ? roomManager.GetCheckpointWorldPosition(checkpointId) : Vector3.zero;
            if (CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterController != null)
            {
                ActivePlayerTransform = CharacterManager.Instance.ActiveCharacterController.transform;
                ActivePlayerTransform.position = spawnPos;
                miniMapController?.BindPlayer(ActivePlayerTransform);
                return;
            }

            GameObject existingPlayer = GameObject.FindWithTag("Player");
            if (existingPlayer != null)
            {
                ActivePlayerTransform = existingPlayer.transform;
                ActivePlayerTransform.position = spawnPos;
                miniMapController?.BindPlayer(ActivePlayerTransform);
            }
        }

        private DungeonData FindDungeonData(string dungeonId)
        {
            for (int i = 0; i < dungeonCatalog.Count; i++)
            {
                if (dungeonCatalog[i] != null && dungeonCatalog[i].dungeonId == dungeonId)
                {
                    return dungeonCatalog[i];
                }
            }
            return dungeonCatalog.Count > 0 ? dungeonCatalog[0] : null;
        }

        private void ResolveReferences()
        {
            if (dungeonManager == null) dungeonManager = FindObjectOfType<DungeonManager>();
            if (roomManager == null) roomManager = FindObjectOfType<RoomManager>();
            if (dungeonEnvironment == null) dungeonEnvironment = FindObjectOfType<DungeonEnvironment>();
            if (miniMapController == null) miniMapController = FindObjectOfType<MiniMapController>();
            if (fogOfWarController == null) fogOfWarController = FindObjectOfType<FogOfWarController>();
            if (saveManager == null) saveManager = FindObjectOfType<DungeonSaveManager>();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Core/DungeonManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.DungeonManager,
    summary: 'Manages dungeon lifecycle, entrance/exit triggers, checkpoints, boundaries, and completion tracking.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Core
{
    /// <summary>
    /// Controls active dungeon layout, checkpoint activation, entrance/exit gates,
    /// and world bounds clamping so players explore safely inside modular dungeon limits.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonManager : MonoBehaviour
    {
        [Header("Dungeon References")]
        [SerializeField] private Transform entrancePoint;
        [SerializeField] private Transform exitPoint;
        [SerializeField] private Bounds dungeonWorldBounds = new Bounds(Vector3.zero, new Vector3(120f, 30f, 120f));
        [SerializeField] private DungeonSaveManager saveManager;

        private readonly HashSet<string> _activatedCheckpoints = new HashSet<string>();

        public DungeonData ActiveData { get; private set; }
        public string ActiveCheckpointId { get; private set; }
        public bool IsDungeonCompleted { get; private set; }

        public event Action<string> OnCheckpointActivated;
        public event Action<DungeonData> OnDungeonCompleted;

        public void InitializeDungeon(DungeonData data, DungeonProgressData progress)
        {
            ActiveData = data;
            _activatedCheckpoints.Clear();

            if (progress != null)
            {
                ActiveCheckpointId = progress.lastCheckpointId;
                IsDungeonCompleted = progress.completed;
                _activatedCheckpoints.Add(progress.lastCheckpointId);
            }
            else if (data != null)
            {
                ActiveCheckpointId = data.defaultCheckpointId;
                IsDungeonCompleted = false;
                _activatedCheckpoints.Add(ActiveCheckpointId);
            }

            if (data != null)
            {
                dungeonWorldBounds = data.worldBounds;
            }
        }

        public void ActivateCheckpoint(string checkpointId)
        {
            if (string.IsNullOrEmpty(checkpointId)) return;
            ActiveCheckpointId = checkpointId;
            _activatedCheckpoints.Add(checkpointId);
            saveManager?.SetCheckpoint(checkpointId);
            OnCheckpointActivated?.Invoke(checkpointId);

            if (WorldManager.HasInstance)
            {
                WorldManager.Instance.RaiseWorldBanner($"Checkpoint Activated: {checkpointId}");
            }
        }

        public bool IsWithinDungeonBoundaries(Vector3 worldPos)
        {
            return dungeonWorldBounds.Contains(worldPos);
        }

        public Vector3 ClampToDungeonBoundaries(Vector3 worldPos)
        {
            return dungeonWorldBounds.ClosestPoint(worldPos);
        }

        public void CompleteDungeonExit()
        {
            if (IsDungeonCompleted) return;
            IsDungeonCompleted = true;
            saveManager?.MarkDungeonCompleted();
            OnDungeonCompleted?.Invoke(ActiveData);

            if (WorldManager.HasInstance)
            {
                WorldManager.Instance.RaiseWorldBanner($"Dungeon Cleared: {ActiveData?.dungeonName}");
            }
        }

        public Vector3 GetEntrancePosition() => entrancePoint != null ? entrancePoint.position : Vector3.zero;
        public Vector3 GetExitPosition() => exitPoint != null ? exitPoint.position : new Vector3(0f, 0f, 40f);
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Core/DungeonData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.DungeonData,
    summary: 'ScriptableObject blueprint defining Dungeon theme, rooms, corridors, lighting, fog presets, and world bounds.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Core
{
    public enum DungeonThemeType
    {
        AncientStoneCrypt,
        SunkenCrystalSanctum,
        LavaVault
    }

    public enum RoomType
    {
        StartingRoom,
        CombatRoom,
        PuzzleRoom,
        TreasureRoom,
        BossRoomPlaceholder,
        SecretRoom,
        SafeRoom,
        ExitRoom
    }

    [Serializable]
    public struct DungeonRoomDefinition
    {
        public string roomId;
        public string displayName;
        public RoomType roomType;
        public Vector2 minimapCoords;
        public Vector2 minimapSize;
        public string areaLightingPresetId;
        public string checkpointId;
        public bool startsDiscovered;
        public List<string> connectedRoomIds;
    }

    /// <summary>
    /// Modular ScriptableObject describing a dungeon map, visual theme, fog, ambient colors, and room graph.
    /// </summary>
    [CreateAssetMenu(fileName = "DungeonData_New", menuName = "Laplace/World System/Dungeon Data", order = 50)]
    public sealed class DungeonData : ScriptableObject
    {
        [Header("Identity & Theme")]
        public string dungeonId = "crimson_crypt";
        public string dungeonName = "Crimson Stone Crypt";
        [TextArea(2, 4)] public string description;
        public DungeonThemeType themeType = DungeonThemeType.AncientStoneCrypt;
        public string startingRoomId = "room_start";
        public string defaultCheckpointId = "cp_start";

        [Header("World Bounds & Navigation")]
        public Bounds worldBounds = new Bounds(Vector3.zero, new Vector3(110f, 24f, 110f));
        public float explorationRadius = 11f;

        [Header("Lighting & Fog Baseline")]
        public Color ambientLightColor = new Color(0.11f, 0.13f, 0.21f, 1f);
        public Color fogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        [Range(0.005f, 0.08f)] public float fogDensity = 0.028f;
        public Color torchLightColor = new Color(1f, 0.62f, 0.24f, 1f);
        public float torchBaseIntensity = 2.6f;

        [Header("Room Graph")]
        public List<DungeonRoomDefinition> rooms = new List<DungeonRoomDefinition>();
    }
}
`,
  },

  // =========================================================================
  // ROOMS
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Rooms/RoomManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.RoomManager,
    summary: 'Registry and lifecycle coordinator for all 8 dungeon room types, room switching, lighting presets, and checkpoints.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Rooms/RoomController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.RoomController,
    summary: 'Per-room controller managing Entrance/Exit anchors, local lights, checkpoints, and Boss Room placeholder hook.',
    content: `using System.Collections.Generic;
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
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Rooms/RoomTrigger.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.RoomTrigger,
    summary: 'Trigger collider notifying RoomController and DungeonManager when the player crosses a chamber threshold.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Rooms
{
    /// <summary>
    /// Placed at room interiors or entrance thresholds with isTrigger = true.
    /// Automatically activates RoomController updates or Exit Room completion.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public sealed class RoomTrigger : MonoBehaviour
    {
        [SerializeField] private RoomController targetRoom;
        [SerializeField] private bool isExitCompletionZone;
        [SerializeField] private string playerTag = "Player";

        private BoxCollider _boxCollider;

        private void Awake()
        {
            _boxCollider = GetComponent<BoxCollider>();
            _boxCollider.isTrigger = true;
            if (targetRoom == null)
            {
                targetRoom = GetComponentInParent<RoomController>();
            }
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag(playerTag)) return;

            targetRoom?.HandleTriggerEntered();

            if (isExitCompletionZone)
            {
                var dm = FindObjectOfType<DungeonManager>();
                dm?.CompleteDungeonExit();
            }
        }
    }
}
`,
  },

  // =========================================================================
  // CORRIDORS
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Corridors/CorridorController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.CorridorController,
    summary: 'Modular corridor controller supporting Straight, Corner, T-Junction, Cross Junction, Narrow, and Wide passages.',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Corridors
{
    public enum CorridorShapeType
    {
        Straight,
        Corner,
        TJunction,
        CrossJunction,
        Narrow,
        Wide
    }

    /// <summary>
    /// Controls modular dungeon corridor geometry variants, dynamic torch lights,
    /// wall decorations, and Android occlusion visibility.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CorridorController : MonoBehaviour
    {
        [Header("Corridor Configuration")]
        [SerializeField] private string corridorId = "corr_01";
        [SerializeField] private CorridorShapeType shapeType = CorridorShapeType.Straight;
        [SerializeField] private float clearWidthMeters = 4.0f;
        [SerializeField] private List<string> linkedRoomIds = new List<string>();

        [Header("Lighting & Decor")]
        [SerializeField] private List<Light> corridorTorches = new List<Light>();
        [SerializeField] private GameObject decorationPropsGroup;

        public string CorridorId => corridorId;
        public CorridorShapeType ShapeType => shapeType;
        public float ClearWidthMeters => clearWidthMeters;
        public IReadOnlyList<string> LinkedRoomIds => linkedRoomIds;

        public void SetDecorationsActive(bool active)
        {
            if (decorationPropsGroup != null)
            {
                decorationPropsGroup.SetActive(active);
            }
        }

        public void SetTorchIntensity(float intensity)
        {
            for (int i = 0; i < corridorTorches.Count; i++)
            {
                if (corridorTorches[i] != null)
                {
                    corridorTorches[i].intensity = intensity;
                }
            }
        }
    }
}
`,
  },

  // =========================================================================
  // DOORS
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Doors/DoorController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.DoorController,
    summary: 'Controls 7 door archetypes (Wooden, Stone, Ancient, Locked, Key, Treasure, Secret), hinge animation, collider blocking, and audio.',
    content: `using System;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Doors
{
    public enum DungeonDoorType
    {
        WoodenDoor,
        StoneDoor,
        AncientDoor,
        LockedDoor,
        KeyDoor,
        TreasureDoor,
        SecretDoor
    }

    /// <summary>
    /// Modular dungeon door controller handling open/close state, key unlocking,
    /// Animator triggers, blocking collider toggle, and SaveSystem sync.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DoorController : MonoBehaviour
    {
        private static readonly int HashIsOpen = Animator.StringToHash("IsOpen");
        private static readonly int HashUnlockTrigger = Animator.StringToHash("Unlock");

        [Header("Door Config")]
        [SerializeField] private string doorId = "door_start_north";
        [SerializeField] private DungeonDoorType doorType = DungeonDoorType.WoodenDoor;
        [SerializeField] private bool startsLocked;
        [SerializeField] private bool startsOpen;
        [SerializeField] private bool requiresKey;

        [Header("References")]
        [SerializeField] private Animator doorAnimator;
        [SerializeField] private Collider blockingCollider;
        [SerializeField] private AudioSource doorAudioSource;
        [SerializeField] private AudioClip openClip;
        [SerializeField] private AudioClip lockedClip;

        public string DoorId => doorId;
        public DungeonDoorType DoorType => doorType;
        public bool IsLocked { get; private set; }
        public bool IsOpen { get; private set; }
        public bool RequiresKey => requiresKey || doorType == DungeonDoorType.KeyDoor || doorType == DungeonDoorType.TreasureDoor;

        public event Action<DoorController, bool> OnDoorStateChanged;

        private void Awake()
        {
            IsLocked = startsLocked || RequiresKey || doorType == DungeonDoorType.LockedDoor;
            IsOpen = startsOpen;
            ApplyPhysicalState();
        }

        public void RestoreSavedState(bool unlocked, bool open)
        {
            if (unlocked) IsLocked = false;
            IsOpen = open;
            ApplyPhysicalState();
        }

        public bool TryInteractOpenOrToggle()
        {
            if (IsLocked)
            {
                if (RequiresKey && WorldManager.HasInstance && WorldManager.Instance.TryConsumeDungeonKey())
                {
                    UnlockDoor();
                }
                else
                {
                    if (doorAudioSource != null && lockedClip != null) doorAudioSource.PlayOneShot(lockedClip);
                    WorldManager.Instance?.RaiseWorldBanner("Door is locked — Key or lever required.");
                    return false;
                }
            }

            SetOpen(!IsOpen);
            return true;
        }

        public void UnlockDoor()
        {
            if (!IsLocked) return;
            IsLocked = false;
            if (doorAnimator != null) doorAnimator.SetTrigger(HashUnlockTrigger);
            FindObjectOfType<DungeonSaveManager>()?.RecordDoorUnlocked(doorId);
            WorldManager.Instance?.RaiseWorldBanner($"Unlocked {doorType}");
        }

        public void SetOpen(bool open)
        {
            if (IsOpen == open) return;
            IsOpen = open;
            ApplyPhysicalState();
            if (doorAudioSource != null && openClip != null) doorAudioSource.PlayOneShot(openClip);
            OnDoorStateChanged?.Invoke(this, IsOpen);
        }

        private void ApplyPhysicalState()
        {
            if (doorAnimator != null) doorAnimator.SetBool(HashIsOpen, IsOpen);
            if (blockingCollider != null) blockingCollider.enabled = !IsOpen;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Doors/DoorInteraction.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.DoorInteraction,
    summary: 'Player-facing interactable wrapper binding DoorController to InteractionDetector prompts.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Interaction;

namespace Laplace.Game.WorldSystem.Doors
{
    /// <summary>
    /// Exposes DoorController to the player WorldInteraction detector with contextual prompt labels.
    /// </summary>
    [RequireComponent(typeof(DoorController))]
    public sealed class DoorInteraction : MonoBehaviour, IWorldInteractable
    {
        [SerializeField] private DoorController doorController;
        [SerializeField] private float interactDistance = 3.0f;

        private void Awake()
        {
            if (doorController == null) doorController = GetComponent<DoorController>();
        }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => doorController != null;

        public string GetInteractionPrompt()
        {
            if (doorController == null) return string.Empty;
            if (doorController.IsLocked)
            {
                return doorController.RequiresKey ? "Unlock with Key [E]" : "Locked Door [E]";
            }
            return doorController.IsOpen ? "Close Door [E]" : "Open Door [E]";
        }

        public void Interact(GameObject interactor)
        {
            doorController?.TryInteractOpenOrToggle();
        }
    }
}
`,
  },

  // =========================================================================
  // TREASURE
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Treasure/TreasureChest.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TreasureChest,
    summary: '4-tier Treasure Chest (Common, Rare, Epic, Legendary) with opening animation, VFX, and one-time loot protection.',
    content: `using System;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Interaction;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Treasure
{
    public enum ChestTier
    {
        Common,
        Rare,
        Epic,
        Legendary
    }

    /// <summary>
    /// Interactive dungeon chest enforcing one-time opening, Animator lid opening,
    /// aura light/particle feedback, and reward payload emission ready for Stage 6 Inventory.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TreasureChest : MonoBehaviour, IWorldInteractable
    {
        private static readonly int HashOpened = Animator.StringToHash("Opened");

        [Header("Chest Identity & Tier")]
        [SerializeField] private string chestId = "chest_crypt_01";
        [SerializeField] private ChestTier tier = ChestTier.Common;
        [SerializeField] private TreasureReward rewardPayload;
        [SerializeField] private bool grantsDungeonKey;

        [Header("Visual & Audio")]
        [SerializeField] private Animator chestAnimator;
        [SerializeField] private ParticleSystem sparkleVfx;
        [SerializeField] private Light chestGlowLight;
        [SerializeField] private AudioSource audioSource;
        [SerializeField] private AudioClip openClip;
        [SerializeField] private float interactDistance = 2.8f;

        public string ChestId => chestId;
        public ChestTier Tier => tier;
        public bool IsOpened { get; private set; }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => !IsOpened;

        public event Action<TreasureChest, TreasureRewardSnapshot> OnChestOpened;

        public void RestoreOpenedState(bool opened)
        {
            IsOpened = opened;
            if (chestAnimator != null) chestAnimator.SetBool(HashOpened, IsOpened);
            if (chestGlowLight != null) chestGlowLight.enabled = !IsOpened;
            if (sparkleVfx != null)
            {
                if (IsOpened) sparkleVfx.Stop();
                else sparkleVfx.Play();
            }
        }

        public string GetInteractionPrompt()
        {
            return IsOpened ? $"{tier} Chest (Looted)" : $"Open {tier} Chest [E]";
        }

        public void Interact(GameObject interactor)
        {
            if (IsOpened) return;

            var saveManager = FindObjectOfType<DungeonSaveManager>();
            if (saveManager != null && saveManager.HasOpenedChest(chestId))
            {
                RestoreOpenedState(true);
                return;
            }

            IsOpened = true;
            if (chestAnimator != null) chestAnimator.SetBool(HashOpened, true);
            if (sparkleVfx != null) sparkleVfx.Play();
            if (chestGlowLight != null) chestGlowLight.enabled = false;
            if (audioSource != null && openClip != null) audioSource.PlayOneShot(openClip);

            TreasureRewardSnapshot snapshot = rewardPayload != null
                ? rewardPayload.CreateSnapshot(tier)
                : TreasureReward.CreateDefaultSnapshot(tier);

            if (grantsDungeonKey && WorldManager.HasInstance)
            {
                WorldManager.Instance.GrantDungeonKey(1);
            }

            saveManager?.RecordChestOpened(chestId);
            OnChestOpened?.Invoke(this, snapshot);
            WorldManager.Instance?.RaiseWorldBanner($"Looted {tier} Chest: +{snapshot.goldAmount} Gold");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Treasure/TreasureRoomManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TreasureRoomManager,
    summary: 'Manages Treasure Room chests, golden aura accents, and completion notification when all vault chests are looted.',
    content: `using System.Collections.Generic;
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
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Treasure/TreasureReward.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TreasureReward,
    summary: 'Serializable reward payload structure emitted by TreasureChest for Stage 6 Inventory integration.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Treasure
{
    [Serializable]
    public struct TreasureRewardSnapshot
    {
        public ChestTier tier;
        public int goldAmount;
        public int bonusExp;
        public string rewardTokenId;
        public int keyCount;
    }

    /// <summary>
    /// Modular ScriptableObject defining configurable treasure chest rewards without coupling to a full inventory system yet.
    /// </summary>
    [CreateAssetMenu(fileName = "TreasureReward_New", menuName = "Laplace/World System/Treasure Reward", order = 51)]
    public sealed class TreasureReward : ScriptableObject
    {
        public int goldAmount = 150;
        public int bonusExp = 120;
        public string rewardTokenId = "relic_crypt_shard";
        public int keyCount;

        public TreasureRewardSnapshot CreateSnapshot(ChestTier tier)
        {
            return new TreasureRewardSnapshot
            {
                tier = tier,
                goldAmount = goldAmount,
                bonusExp = bonusExp,
                rewardTokenId = rewardTokenId,
                keyCount = keyCount
            };
        }

        public static TreasureRewardSnapshot CreateDefaultSnapshot(ChestTier tier)
        {
            int gold = tier switch
            {
                ChestTier.Rare => 300,
                ChestTier.Epic => 650,
                ChestTier.Legendary => 1200,
                _ => 120
            };

            return new TreasureRewardSnapshot
            {
                tier = tier,
                goldAmount = gold,
                bonusExp = gold / 2,
                rewardTokenId = $"token_{tier.ToString().ToLowerInvariant()}",
                keyCount = 0
            };
        }
    }
}
`,
  },

  // =========================================================================
  // TRAPS
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Traps/TrapController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TrapController,
    summary: 'Supports all 7 dungeon trap types (Spike, Pressure Plate, Falling Rock, Dart, Fire, Poison Gas, Moving Platform) with telegraph & cooldown.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Traps
{
    public enum DungeonTrapType
    {
        SpikeTrap,
        PressurePlate,
        FallingRock,
        DartTrap,
        FireTrap,
        PoisonGasTrap,
        MovingPlatform
    }

    public enum TrapLifecycleState
    {
        Armed,
        Telegraphing,
        Active,
        Cooldown
    }

    /// <summary>
    /// Modular dungeon hazard controller supporting timed cycles and trigger activation,
    /// firing TrapDamage onto Stage 4 player HealthSystem when active.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TrapController : MonoBehaviour
    {
        [Header("Trap Config")]
        [SerializeField] private string trapId = "trap_01";
        [SerializeField] private DungeonTrapType trapType = DungeonTrapType.SpikeTrap;
        [SerializeField] private bool cyclicInterval = true;
        [SerializeField] private float telegraphSeconds = 0.45f;
        [SerializeField] private float activeSeconds = 1.4f;
        [SerializeField] private float cooldownSeconds = 2.6f;

        [Header("Effects")]
        [SerializeField] private Animator trapAnimator;
        [SerializeField] private ParticleSystem trapVfx;
        [SerializeField] private TrapDamage trapDamage;
        [SerializeField] private Transform movingPlatformTarget;
        [SerializeField] private Vector3 platformEndOffset = new Vector3(4f, 0f, 0f);
        [SerializeField] private float platformSpeed = 1.8f;

        private float _stateTimer;
        private Vector3 _platformOrigin;

        public string TrapId => trapId;
        public DungeonTrapType TrapType => trapType;
        public TrapLifecycleState State { get; private set; } = TrapLifecycleState.Armed;

        public event Action<TrapController, TrapLifecycleState> OnTrapStateChanged;

        private void Awake()
        {
            if (trapDamage == null) trapDamage = GetComponent<TrapDamage>();
            if (movingPlatformTarget == null) movingPlatformTarget = transform;
            _platformOrigin = movingPlatformTarget.localPosition;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (trapType == DungeonTrapType.MovingPlatform)
            {
                float pingPong = Mathf.PingPong(Time.time * platformSpeed, 1f);
                movingPlatformTarget.localPosition = Vector3.Lerp(_platformOrigin, _platformOrigin + platformEndOffset, pingPong);
                return;
            }

            if (State == TrapLifecycleState.Armed)
            {
                if (cyclicInterval)
                {
                    _stateTimer += dt;
                    if (_stateTimer >= cooldownSeconds)
                    {
                        ArmAndTrigger();
                    }
                }
                return;
            }

            _stateTimer += dt;
            if (State == TrapLifecycleState.Telegraphing && _stateTimer >= telegraphSeconds)
            {
                EnterState(TrapLifecycleState.Active);
            }
            else if (State == TrapLifecycleState.Active && _stateTimer >= activeSeconds)
            {
                EnterState(TrapLifecycleState.Cooldown);
            }
            else if (State == TrapLifecycleState.Cooldown && _stateTimer >= cooldownSeconds)
            {
                EnterState(TrapLifecycleState.Armed);
            }
        }

        public void ArmAndTrigger()
        {
            if (State != TrapLifecycleState.Armed) return;
            EnterState(TrapLifecycleState.Telegraphing);
        }

        public void ApplyToVictim(Collider other)
        {
            if (State == TrapLifecycleState.Active || trapType == DungeonTrapType.PoisonGasTrap)
            {
                trapDamage?.ApplyTrapHit(other.gameObject, trapType);
            }
        }

        private void EnterState(TrapLifecycleState next)
        {
            State = next;
            _stateTimer = 0f;
            if (trapAnimator != null)
            {
                trapAnimator.SetBool("Active", next == TrapLifecycleState.Active);
            }
            if (trapVfx != null)
            {
                if (next == TrapLifecycleState.Active) trapVfx.Play();
                else if (next == TrapLifecycleState.Armed || next == TrapLifecycleState.Cooldown) trapVfx.Stop();
            }
            OnTrapStateChanged?.Invoke(this, next);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Traps/TrapTrigger.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TrapTrigger,
    summary: 'Trigger collider firing TrapController telegraph on player step or applying active trap damage.',
    content: `using UnityEngine;

namespace Laplace.Game.WorldSystem.Traps
{
    /// <summary>
    /// Detects player entry or stay inside trap zone to trigger Pressure Plates or apply active trap hits.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public sealed class TrapTrigger : MonoBehaviour
    {
        [SerializeField] private TrapController trapController;
        [SerializeField] private string playerTag = "Player";

        private void Awake()
        {
            GetComponent<BoxCollider>().isTrigger = true;
            if (trapController == null) trapController = GetComponentInParent<TrapController>();
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag(playerTag) || trapController == null) return;
            trapController.ArmAndTrigger();
            trapController.ApplyToVictim(other);
        }

        private void OnTriggerStay(Collider other)
        {
            if (!other.CompareTag(playerTag) || trapController == null) return;
            trapController.ApplyToVictim(other);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Traps/TrapDamage.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_CORE_SCRIPT_GUIDS.TrapDamage,
    summary: 'Integrates trap damage directly with Stage 4 CharacterStats.Defense, HealthSystem.ApplyDamage(), and hit-interval invulnerability.',
    content: `using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Traps
{
    /// <summary>
    /// Resolves trap damage against Stage 4 HealthSystem and CharacterStats,
    /// enforcing per-target hit cooldown so continuous gas or fire zones tick fairly.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TrapDamage : MonoBehaviour
    {
        [SerializeField] private float rawDamage = 135f;
        [SerializeField] private float hitCooldownSeconds = 1.0f;

        private readonly Dictionary<int, float> _lastHitTimeByTarget = new Dictionary<int, float>();

        public void ApplyTrapHit(GameObject victim, DungeonTrapType trapType)
        {
            if (victim == null) return;
            int id = victim.GetInstanceID();
            float now = Time.time;

            if (_lastHitTimeByTarget.TryGetValue(id, out float lastHit) && now - lastHit < hitCooldownSeconds)
            {
                return;
            }

            var health = victim.GetComponent<HealthSystem>() ?? victim.GetComponentInParent<HealthSystem>();
            if (health == null || health.IsDead) return;

            var stats = victim.GetComponent<CharacterStats>() ?? victim.GetComponentInParent<CharacterStats>();
            float defense = stats != null ? stats.Defense : 0f;

            _lastHitTimeByTarget[id] = now;
            float applied = health.ApplyDamage(rawDamage, defense);

            var anim = victim.GetComponent<CharacterAnimationController>() ?? victim.GetComponentInParent<CharacterAnimationController>();
            if (health.IsDead)
            {
                anim?.TriggerDeath();
                WorldManager.Instance?.RespawnPlayerAtCheckpoint();
            }
            else
            {
                anim?.TriggerHitReaction();
                WorldManager.Instance?.RaiseWorldBanner($"{trapType} hit for {Mathf.RoundToInt(applied)} DMG");
            }
        }
    }
}
`,
  },
];
