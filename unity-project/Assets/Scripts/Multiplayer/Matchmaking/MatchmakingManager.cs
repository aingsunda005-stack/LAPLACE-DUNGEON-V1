using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Matchmaking
{
    public enum MatchmakingStatus
    {
        Idle,
        Searching,
        MatchFound,
        NoMatchAvailable,
        Cancelled,
        Error
    }

    public class MatchmakingManager : MonoBehaviour
    {
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private NetworkConfig networkConfig;

        public MatchmakingStatus Status { get; private set; } = MatchmakingStatus.Idle;
        public List<Lobby> DiscoveredLobbies { get; } = new List<Lobby>();

        private CancellationTokenSource searchCts;

        public event Action<MatchmakingStatus, string> OnMatchmakingStatusChanged;
        public event Action<IReadOnlyList<Lobby>> OnRoomsFound;

        public async Task<IReadOnlyList<Lobby>> SearchPublicRoomsAsync(ServerRegion region)
        {
            if (networkConfig == null || !networkConfig.IsUgsConfigured() || !MultiplayerAuthentication.Instance.IsSessionAuthenticated)
            {
                UpdateStatus(MatchmakingStatus.Error, "UGS Lobby or Account Auth is not configured.");
                return Array.Empty<Lobby>();
            }

            CancelMatchmaking();
            searchCts = new CancellationTokenSource();
            UpdateStatus(MatchmakingStatus.Searching, $"Searching UGS Lobby ({networkConfig.GetRegionCode(region)})...");

            try
            {
                var options = new QueryLobbiesOptions
                {
                    Count = 20,
                    Filters = new List<QueryFilter>
                    {
                        new QueryFilter(QueryFilter.FieldOptions.AvailableSlots, "0", QueryFilter.OpOptions.GT),
                        new QueryFilter(QueryFilter.FieldOptions.S1, networkConfig.GetRegionCode(region), QueryFilter.OpOptions.EQ)
                    }
                };

                QueryResponse response = await LobbyService.Instance.QueryLobbiesAsync(options);
                if (searchCts.IsCancellationRequested)
                {
                    UpdateStatus(MatchmakingStatus.Cancelled, "Matchmaking cancelled.");
                    return Array.Empty<Lobby>();
                }

                DiscoveredLobbies.Clear();
                DiscoveredLobbies.AddRange(response.Results);
                OnRoomsFound?.Invoke(DiscoveredLobbies);

                if (DiscoveredLobbies.Count == 0)
                    UpdateStatus(MatchmakingStatus.NoMatchAvailable, "No active public rooms found.");
                else
                    UpdateStatus(MatchmakingStatus.MatchFound, $"Found {DiscoveredLobbies.Count} active room(s).");

                return DiscoveredLobbies;
            }
            catch (Exception ex)
            {
                NetworkLogger.LogError($"Room search failed: {ex.Message}");
                UpdateStatus(MatchmakingStatus.Error, ex.Message);
                return Array.Empty<Lobby>();
            }
        }

        public void CancelMatchmaking()
        {
            if (searchCts != null)
            {
                searchCts.Cancel();
                searchCts.Dispose();
                searchCts = null;
            }
            if (Status == MatchmakingStatus.Searching)
            {
                UpdateStatus(MatchmakingStatus.Cancelled, "Matchmaking cancelled.");
            }
        }

        private void UpdateStatus(MatchmakingStatus next, string message)
        {
            Status = next;
            OnMatchmakingStatusChanged?.Invoke(next, message);
        }
    }
}
