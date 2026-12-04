using System;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Connection
{
    public enum ConnectionStatus
    {
        Disconnected,
        Connecting,
        Connected,
        Reconnecting,
        ConnectionFailed
    }

    public class ConnectionManager : PersistentSingleton<ConnectionManager>
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private ConnectionHandler connectionHandler;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private DisconnectHandler disconnectHandler;

        public ConnectionStatus Status { get; private set; } = ConnectionStatus.Disconnected;
        public ServerRegion ActiveRegion { get; private set; } = ServerRegion.AsiaPacificSingapore;
        public int CurrentPingMs { get; private set; }
        public string LastErrorReason { get; private set; } = string.Empty;

        private float pingSampleTimer;
        private float timeoutRemaining;

        public event Action<ConnectionStatus, string> OnStatusChanged;
        public event Action<int> OnPingUpdated;

        private void Start()
        {
            if (networkConfig != null)
                ActiveRegion = networkConfig.DefaultRegion;
        }

        private void Update()
        {
            if (Status == ConnectionStatus.Connecting && timeoutRemaining > 0f)
            {
                timeoutRemaining -= Time.unscaledDeltaTime;
                if (timeoutRemaining <= 0f)
                {
                    FailConnection("Connection timed out.");
                }
            }

            if (Status == ConnectionStatus.Connected)
            {
                pingSampleTimer += Time.unscaledDeltaTime;
                if (pingSampleTimer >= 1.0f)
                {
                    pingSampleTimer = 0f;
                    CurrentPingMs = NetworkManagerController.Instance != null
                        ? NetworkManagerController.Instance.MeasurePingMilliseconds()
                        : 0;
                    OnPingUpdated?.Invoke(CurrentPingMs);
                }
            }
        }

        public void SetRegion(ServerRegion region)
        {
            ActiveRegion = region;
            NetworkLogger.LogInfo($"Server region switched to {region}");
        }

        public void BeginConnecting()
        {
            timeoutRemaining = networkConfig != null ? networkConfig.connectionTimeoutSeconds : 15f;
            SetStatus(ConnectionStatus.Connecting, "Connecting to server...");
        }

        public void MarkConnected()
        {
            timeoutRemaining = 0f;
            LastErrorReason = string.Empty;
            SetStatus(ConnectionStatus.Connected, "Connected.");
        }

        public void MarkReconnecting(string reason)
        {
            SetStatus(ConnectionStatus.Reconnecting, reason);
        }

        public void FailConnection(string reason)
        {
            LastErrorReason = reason;
            SetStatus(ConnectionStatus.ConnectionFailed, reason);
            NetworkLogger.LogError($"Connection failed: {reason}");
        }

        public void DisconnectGracefully(string reason = "Disconnected by player")
        {
            NetworkManagerController.Instance?.ShutdownNetwork();
            SetStatus(ConnectionStatus.Disconnected, reason);
        }

        private void SetStatus(ConnectionStatus next, string message)
        {
            Status = next;
            OnStatusChanged?.Invoke(next, message);
        }
    }
}
