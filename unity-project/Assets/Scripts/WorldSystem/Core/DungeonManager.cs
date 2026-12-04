using System;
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
