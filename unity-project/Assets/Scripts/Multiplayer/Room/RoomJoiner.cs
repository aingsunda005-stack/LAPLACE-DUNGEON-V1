using System;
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
    public class RoomJoiner : MonoBehaviour
    {
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private RoomManager roomManager;

        public event Action<string> OnJoinError;

        public async Task<bool> JoinRoomByIdAsync(string roomCode, string password)
        {
            if (string.IsNullOrWhiteSpace(roomCode))
            {
                OnJoinError?.Invoke("Room ID is required.");
                return false;
            }

            connectionManager?.BeginConnecting();

            try
            {
                var options = new JoinLobbyByCodeOptions
                {
                    Password = string.IsNullOrWhiteSpace(password) ? null : password
                };
                Lobby lobby = await LobbyService.Instance.JoinLobbyByCodeAsync(roomCode.Trim().ToUpperInvariant(), options);
                return await ConnectClientToLobbyRelayAsync(lobby);
            }
            catch (LobbyServiceException ex)
            {
                string msg = ex.Reason switch
                {
                    LobbyExceptionReason.LobbyNotFound => "Room not found or expired.",
                    LobbyExceptionReason.LobbyFull => "Room is full.",
                    LobbyExceptionReason.IncorrectPassword => "Incorrect room password.",
                    _ => ex.Message
                };
                OnJoinError?.Invoke(msg);
                connectionManager?.FailConnection(msg);
                return false;
            }
        }

        public async Task<bool> JoinLobbyAsync(Lobby lobby, string password)
        {
            if (lobby == null) return false;
            connectionManager?.BeginConnecting();

            try
            {
                var options = new JoinLobbyByIdOptions
                {
                    Password = string.IsNullOrWhiteSpace(password) ? null : password
                };
                Lobby joined = await LobbyService.Instance.JoinLobbyByIdAsync(lobby.Id, options);
                return await ConnectClientToLobbyRelayAsync(joined);
            }
            catch (Exception ex)
            {
                OnJoinError?.Invoke(ex.Message);
                connectionManager?.FailConnection(ex.Message);
                return false;
            }
        }

        private async Task<bool> ConnectClientToLobbyRelayAsync(Lobby lobby)
        {
            if (lobby.Data == null || !lobby.Data.TryGetValue("RelayJoinCode", out var codeObj))
            {
                connectionManager?.FailConnection("Lobby missing Relay Join Code.");
                return false;
            }

            JoinAllocation joinAlloc = await RelayService.Instance.JoinAllocationAsync(codeObj.Value);
            bool started = NetworkManagerController.Instance.StartClientWithRelay(joinAlloc);
            if (!started)
            {
                connectionManager?.FailConnection("NGO Client failed to start transport.");
                return false;
            }

            var snapshot = new RoomInfoSnapshot
            {
                roomId = lobby.LobbyCode,
                roomName = lobby.Name,
                relayJoinCode = codeObj.Value,
                ownerPlayerId = lobby.HostId,
                visibility = lobby.IsPrivate ? RoomVisibility.Private : RoomVisibility.Public,
                currentPlayers = lobby.Players.Count,
                maxPlayers = lobby.MaxPlayers,
                hasPassword = lobby.HasPassword
            };

            roomManager?.SetActiveRoom(lobby, snapshot);
            reconnectManager?.RecordActiveSessionForRecovery(lobby.LobbyCode, codeObj.Value);
            connectionManager?.MarkConnected();
            return true;
        }
    }
}
