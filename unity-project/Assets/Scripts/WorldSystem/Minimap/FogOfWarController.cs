using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Tracks revealed dungeon rooms and exploration grid tiles for MiniMap Fog of War.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FogOfWarController : MonoBehaviour
    {
        [SerializeField] private float revealRadiusMeters = 11f;

        private readonly HashSet<string> _revealedRoomIds = new HashSet<string>();
        private readonly HashSet<Vector2Int> _revealedGridCells = new HashSet<Vector2Int>();

        public event Action<string> OnRoomFogRevealed;

        public void InitializeFog(DungeonData data, DungeonProgressData progress)
        {
            _revealedRoomIds.Clear();
            _revealedGridCells.Clear();
            if (data != null) revealRadiusMeters = Mathf.Max(4f, data.explorationRadius);

            if (progress?.discoveredRoomIds != null)
            {
                foreach (string roomId in progress.discoveredRoomIds)
                {
                    if (!string.IsNullOrEmpty(roomId)) _revealedRoomIds.Add(roomId);
                }
            }
        }

        public void RevealRoom(string roomId)
        {
            if (string.IsNullOrEmpty(roomId)) return;
            if (_revealedRoomIds.Add(roomId))
            {
                OnRoomFogRevealed?.Invoke(roomId);
            }
        }

        public void RevealAroundPosition(Vector3 worldPos)
        {
            int cellSize = 4;
            int radiusCells = Mathf.CeilToInt(revealRadiusMeters / cellSize);
            int cx = Mathf.RoundToInt(worldPos.x / cellSize);
            int cz = Mathf.RoundToInt(worldPos.z / cellSize);

            for (int dx = -radiusCells; dx <= radiusCells; dx++)
            {
                for (int dz = -radiusCells; dz <= radiusCells; dz++)
                {
                    if (dx * dx + dz * dz <= radiusCells * radiusCells)
                    {
                        _revealedGridCells.Add(new Vector2Int(cx + dx, cz + dz));
                    }
                }
            }
        }

        public bool IsRoomRevealed(string roomId) => _revealedRoomIds.Contains(roomId);
        public int RevealedCellCount => _revealedGridCells.Count;
    }
}
