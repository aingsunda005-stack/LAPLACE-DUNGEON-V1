using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using Unity.Services.Relay;
using Unity.Services.Relay.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Room
{
    public class RoomCreator : MonoBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private RoomManager roomManager;

        public async Task<RoomInfoSnapshot> CreateRoomAsync(RoomSettings settings)
        {
            if (networkConfig == null || !networkConfig.IsUgsConfigured())
            {
                connectionManager?.FailConnection("UGS Lobby/Relay is not configured.");
                return null;
            }

            if (!MultiplayerAuthentication.Instance.IsSessionAuthenticated)
            {
                connectionManager?.FailConnection("Authenticate account before creating a room.");
                return null;
            }

            connectionManager?.BeginConnecting();

            try
            {
                int maxConnections = Mathf.Clamp(settings.maxPlayers, 2, 4) - 1;
                Allocation allocation = await RelayService.Instance.CreateAllocationAsync(maxConnections);
                string relayJoinCode = await RelayService.Instance.GetJoinCodeAsync(allocation.AllocationId);

                var lobbyOptions = new CreateLobbyOptions
                {
                    IsPrivate = settings.visibility == RoomVisibility.Private,
                    Password = string.IsNullOrWhiteSpace(settings.password) ? null : settings.password,
                    Data = new Dictionary<string, DataObject>
                    {
                        { "RelayJoinCode", new DataObject(DataObject.VisibilityOptions.Member, relayJoinCode) },
                        { "DungeonId", new DataObject(DataObject.VisibilityOptions.Public, settings.dungeonId) },
                        { "Difficulty", new DataObject(DataObject.VisibilityOptions.Public, settings.difficulty.ToString()) },
                        { "S1", new DataObject(DataObject.VisibilityOptions.Public, networkConfig.GetRegionCode(connectionManager.ActiveRegion), DataObject.IndexOptions.S1) }
                    }
                };

                Lobby lobby = await LobbyService.Instance.CreateLobbyAsync(settings.roomName, settings.maxPlayers, lobbyOptions);
                bool started = NetworkManagerController.Instance.StartHostWithRelay(allocation);
                if (!started)
                {
                    await LobbyService.Instance.DeleteLobbyAsync(lobby.Id);
                    connectionManager?.FailConnection("Failed to start NGO Host over Unity Transport.");
                    return null;
                }

                var snapshot = new RoomInfoSnapshot
                {
                    roomId = lobby.LobbyCode,
                    roomName = lobby.Name,
                    relayJoinCode = relayJoinCode,
                    ownerPlayerId = MultiplayerAuthentication.Instance.PlayerId,
                    visibility = settings.visibility,
                    dungeonId = settings.dungeonId,
                    difficulty = settings.difficulty,
                    currentPlayers = lobby.Players.Count,
                    maxPlayers = lobby.MaxPlayers,
                    hasPassword = lobby.HasPassword
                };

                roomManager?.SetActiveRoom(lobby, snapshot);
                reconnectManager?.RecordActiveSessionForRecovery(lobby.LobbyCode, relayJoinCode);
                connectionManager?.MarkConnected();
                return snapshot;
            }
            catch (Exception ex)
            {
                NetworkLogger.LogError($"CreateRoom failed: {ex.Message}");
                connectionManager?.FailConnection(ex.Message);
                return null;
            }
        }
    }
}
