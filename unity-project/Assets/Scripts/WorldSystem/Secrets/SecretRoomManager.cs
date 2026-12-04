using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Minimap;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Secrets
{
    /// <summary>
    /// Coordinates hidden chamber discovery states, hidden door reveal events, and persistence.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SecretRoomManager : MonoBehaviour
    {
        [SerializeField] private List<HiddenDoorController> hiddenDoors = new List<HiddenDoorController>();
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private DungeonSaveManager saveManager;

        private readonly HashSet<string> _discoveredSecrets = new HashSet<string>();

        public event Action<string> OnSecretRoomDiscovered;

        public void SyncWithSave(DungeonProgressData progress)
        {
            _discoveredSecrets.Clear();
            if (progress != null && progress.discoveredSecretRoomIds != null)
            {
                foreach (string id in progress.discoveredSecretRoomIds)
                {
                    if (!string.IsNullOrEmpty(id)) _discoveredSecrets.Add(id);
                }
            }

            for (int i = 0; i < hiddenDoors.Count; i++)
            {
                HiddenDoorController door = hiddenDoors[i];
                if (door == null) continue;
                bool revealed = _discoveredSecrets.Contains(door.SecretRoomId);
                door.RestoreRevealedState(revealed);
            }
        }

        public void NotifySecretDiscovered(string secretRoomId)
        {
            if (string.IsNullOrEmpty(secretRoomId) || !_discoveredSecrets.Add(secretRoomId))
            {
                return;
            }

            fogOfWarController?.RevealRoom(secretRoomId);
            saveManager?.RecordSecretRoomDiscovered(secretRoomId);
            OnSecretRoomDiscovered?.Invoke(secretRoomId);
            WorldManager.Instance?.RaiseWorldBanner($"Secret Chamber Discovered!");
        }
    }
}
