using System;
using System.Threading.Tasks;
using UnityEngine;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Room;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Connection
{
    public class ReconnectManager : MonoBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private RoomJoiner roomJoiner;

        public bool IsReconnecting { get; private set; }
        public float RemainingTimerSeconds { get; private set; }
        public string LastRoomId { get; private set; } = string.Empty;
        public string LastJoinCode { get; private set; } = string.Empty;

        public event Action<float> OnReconnectTimerTick;
        public event Action<bool, string> OnReconnectCompleted;

        public void RecordActiveSessionForRecovery(string roomId, string relayJoinCode)
        {
            LastRoomId = roomId;
            LastJoinCode = relayJoinCode;
        }

        public void ClearRecoverySession()
        {
            LastRoomId = string.Empty;
            LastJoinCode = string.Empty;
        }

        private void Update()
        {
            if (!IsReconnecting) return;
            RemainingTimerSeconds = Mathf.Max(0f, RemainingTimerSeconds - Time.unscaledDeltaTime);
            OnReconnectTimerTick?.Invoke(RemainingTimerSeconds);

            if (RemainingTimerSeconds <= 0f)
            {
                IsReconnecting = false;
                connectionManager?.FailConnection("Reconnect grace window expired.");
                OnReconnectCompleted?.Invoke(false, "Reconnect timed out.");
            }
        }

        public async void BeginAutomaticReconnect()
        {
            if (IsReconnecting) return;
            if (string.IsNullOrEmpty(LastRoomId))
            {
                connectionManager?.DisconnectGracefully("No active room session to recover.");
                return;
            }

            IsReconnecting = true;
            RemainingTimerSeconds = networkConfig != null ? networkConfig.reconnectGraceSeconds : 20f;
            connectionManager?.MarkReconnecting("Connection lost. Attempting session & room recovery...");
            await TryReconnectAsync();
        }

        public async Task<bool> TryReconnectAsync()
        {
            if (Application.internetReachability == NetworkReachability.NotReachable)
            {
                NetworkLogger.LogWarning("Cannot reconnect: Device has no internet access.");
                return false;
            }

            if (roomJoiner == null || string.IsNullOrEmpty(LastRoomId))
            {
                IsReconnecting = false;
                OnReconnectCompleted?.Invoke(false, "Previous room unavailable.");
                return false;
            }

            bool rejoined = await roomJoiner.JoinRoomByIdAsync(LastRoomId, string.Empty);
            if (!rejoined)
            {
                NetworkLogger.LogWarning("Reconnect attempt did not receive server confirmation.");
                return false;
            }

            IsReconnecting = false;
            connectionManager?.MarkConnected();
            OnReconnectCompleted?.Invoke(true, $"Recovered room {LastRoomId} after server confirmation.");
            return true;
        }
    }
}
