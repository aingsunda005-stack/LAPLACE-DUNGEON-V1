using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Unity.Netcode;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Room
{
    public class RoomManager : PersistentSingleton<RoomManager>
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private DisconnectHandler disconnectHandler;

        public Lobby ActiveLobby { get; private set; }
        public RoomInfoSnapshot CurrentRoom { get; private set; }
        public bool IsRoomOwner =>
            ActiveLobby != null &&
            MultiplayerAuthentication.Instance != null &&
            ActiveLobby.HostId == MultiplayerAuthentication.Instance.UgsPlayerId;

        private float heartbeatTimer;
        private readonly Dictionary<ulong, string> clientToPlayerId = new Dictionary<ulong, string>();

        public event Action<RoomInfoSnapshot> OnRoomUpdated;
        public event Action<string> OnRoomClosedOrLeft;

        private void Update()
        {
            if (ActiveLobby == null || !IsRoomOwner) return;
            heartbeatTimer += Time.unscaledDeltaTime;
            if (heartbeatTimer >= 15.0f)
            {
                heartbeatTimer = 0f;
                _ = SendLobbyHeartbeatAsync();
            }
        }

        public void SetActiveRoom(Lobby lobby, RoomInfoSnapshot snapshot)
        {
            ActiveLobby = lobby;
            CurrentRoom = snapshot;
            OnRoomUpdated?.Invoke(CurrentRoom);
        }

        public async Task LeaveRoomAsync()
        {
            if (ActiveLobby == null) return;
            disconnectHandler?.SetIntentionalLeave(true);

            try
            {
                string ugsId = MultiplayerAuthentication.Instance.UgsPlayerId;
                if (IsRoomOwner)
                    await LobbyService.Instance.DeleteLobbyAsync(ActiveLobby.Id);
                else
                    await LobbyService.Instance.RemovePlayerAsync(ActiveLobby.Id, ugsId);
            }
            catch (Exception ex)
            {
                NetworkLogger.LogWarning($"LeaveRoom cleanup warning: {ex.Message}");
            }

            ActiveLobby = null;
            CurrentRoom = null;
            NetworkManagerController.Instance?.ShutdownNetwork();
            OnRoomClosedOrLeft?.Invoke("Left multiplayer room.");
        }

        public async Task<bool> KickPlayerAsync(string targetUgsPlayerId, ulong targetClientId)
        {
            if (!IsRoomOwner || ActiveLobby == null)
            {
                NetworkLogger.LogWarning("Only the Room Owner can kick players.");
                return false;
            }

            try
            {
                await LobbyService.Instance.RemovePlayerAsync(ActiveLobby.Id, targetUgsPlayerId);
                if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsServer)
                {
                    NetworkManager.Singleton.DisconnectClient(targetClientId, "Removed by Room Owner.");
                }
                return true;
            }
            catch (Exception ex)
            {
                NetworkLogger.LogError($"Kick player failed: {ex.Message}");
                return false;
            }
        }

        public void HandleServerClientRemoved(ulong clientId)
        {
            clientToPlayerId.Remove(clientId);
            if (CurrentRoom != null)
            {
                CurrentRoom.currentPlayers = Mathf.Max(1, CurrentRoom.currentPlayers - 1);
                OnRoomUpdated?.Invoke(CurrentRoom);
            }
        }

        private async Task SendLobbyHeartbeatAsync()
        {
            if (ActiveLobby == null) return;
            try
            {
                await LobbyService.Instance.SendHeartbeatPingAsync(ActiveLobby.Id);
            }
            catch (Exception ex)
            {
                NetworkLogger.LogWarning($"Lobby heartbeat failed: {ex.Message}");
            }
        }
    }
}
