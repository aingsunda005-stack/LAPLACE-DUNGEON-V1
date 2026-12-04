using System;
using System.Threading.Tasks;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Room;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Matchmaking
{
    public class QuickMatchManager : MonoBehaviour
    {
        [SerializeField] private MatchmakingManager matchmakingManager;
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private RoomJoiner roomJoiner;

        public event Action<string> OnQuickMatchNotification;

        public async Task<bool> StartQuickMatchAsync()
        {
            if (matchmakingManager == null || roomJoiner == null || connectionManager == null)
            {
                OnQuickMatchNotification?.Invoke("QuickMatch dependencies missing.");
                return false;
            }

            try
            {
                var lobbies = await matchmakingManager.SearchPublicRoomsAsync(connectionManager.ActiveRegion);
                if (lobbies.Count == 0)
                {
                    OnQuickMatchNotification?.Invoke("No matching public room open. Create a room to host.");
                    return false;
                }

                Lobby selected = lobbies[0];
                OnQuickMatchNotification?.Invoke($"Match found: {selected.Name}. Joining...");
                return await roomJoiner.JoinLobbyAsync(selected, string.Empty);
            }
            catch (LobbyServiceException ex)
            {
                NetworkLogger.LogError($"QuickMatch failed: {ex.Message}");
                OnQuickMatchNotification?.Invoke(ex.Message);
                return false;
            }
        }
    }
}
