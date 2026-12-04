using System;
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
