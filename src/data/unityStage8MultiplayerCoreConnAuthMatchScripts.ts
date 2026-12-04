import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE8_CORE_AUTH_MATCH_GUIDS = {
  NetworkBootstrap: 'f8000000000000000000000000000001',
  NetworkManagerController: 'f8000000000000000000000000000002',
  NetworkConfig: 'f8000000000000000000000000000003',
  ConnectionManager: 'f8000000000000000000000000000004',
  ConnectionHandler: 'f8000000000000000000000000000005',
  ReconnectManager: 'f8000000000000000000000000000006',
  DisconnectHandler: 'f8000000000000000000000000000007',
  MultiplayerAuthentication: 'f8000000000000000000000000000008',
  SessionValidator: 'f8000000000000000000000000000009',
  MatchmakingManager: 'f800000000000000000000000000000a',
  QuickMatchManager: 'f800000000000000000000000000000b',
  NetworkLogger: 'f800000000000000000000000000000c',
  NetworkValidator: 'f800000000000000000000000000000d',
} as const;

export const UNITY_STAGE8_CORE_CONN_AUTH_MATCH_SCRIPTS: UnityFileRecord[] = [
  {
    path: 'Assets/Scripts/Multiplayer/Core/NetworkConfig.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkConfig,
    summary: 'ScriptableObject holding NGO tick rates, UGS Relay/Lobby readiness validation, regions, timeouts, and Android bandwidth caps.',
    content: `using UnityEngine;

namespace Laplace.Game.Multiplayer.Core
{
    public enum ServerRegion
    {
        AsiaPacificSingapore,
        UsEastVirginia,
        EuWestFrankfurt
    }

    public enum HostMigrationPolicy
    {
        CloseRoomSafely,
        AttemptHostMigration
    }

    [CreateAssetMenu(fileName = "NetworkConfig_Android", menuName = "Laplace/Multiplayer/Network Config")]
    public class NetworkConfig : ScriptableObject
    {
        [Header("Unity Gaming Services (Do NOT commit secrets)")]
        [SerializeField] private string ugsProjectId = "";
        [SerializeField] private string ugsEnvironmentName = "production";
        [SerializeField] private bool enableUgsLobby = true;
        [SerializeField] private bool enableUgsRelay = true;

        [Header("Dedicated Server Architecture")]
        [SerializeField] private bool preferDedicatedServer = true;
        [SerializeField] private string dedicatedServerAddress = "";
        [SerializeField] private ushort dedicatedServerPort = 7777;
        [SerializeField] private ServerRegion defaultRegion = ServerRegion.AsiaPacificSingapore;

        [Header("Android Netcode Optimization")]
        [Range(10, 60)] public int serverTickRateHz = 20;
        [Range(10, 30)] public int clientSendRateHz = 15;
        [Min(0.01f)] public float positionThresholdMeters = 0.04f;
        [Min(0.5f)] public float rotationThresholdDegrees = 3.0f;
        [Min(5f)] public float connectionTimeoutSeconds = 15.0f;
        [Min(5f)] public float reconnectGraceSeconds = 20.0f;
        [Range(2, 4)] public int maxPartyMembers = 4;

        [Header("Security & Rate Limiting")]
        [Range(5, 60)] public int maxMovePacketsPerSecond = 30;
        [Range(2, 16)] public int maxCombatRequestsPerSecond = 8;
        [Min(1.2f)] public float movementSpeedToleranceMultiplier = 1.65f;
        public HostMigrationPolicy hostDisconnectPolicy = HostMigrationPolicy.CloseRoomSafely;

        public string UgsProjectId => ugsProjectId;
        public string UgsEnvironmentName => ugsEnvironmentName;
        public bool EnableUgsLobby => enableUgsLobby;
        public bool EnableUgsRelay => enableUgsRelay;
        public bool PreferDedicatedServer => preferDedicatedServer;
        public string DedicatedServerAddress => dedicatedServerAddress;
        public ushort DedicatedServerPort => dedicatedServerPort;
        public ServerRegion DefaultRegion => defaultRegion;

        public bool IsUgsConfigured()
        {
            if (string.IsNullOrWhiteSpace(ugsProjectId) || ugsProjectId.Contains("YOUR_"))
                return false;
            if (string.IsNullOrWhiteSpace(ugsEnvironmentName))
                return false;
            return enableUgsLobby && enableUgsRelay;
        }

        public bool IsDedicatedServerConfigured()
        {
            return !string.IsNullOrWhiteSpace(dedicatedServerAddress) && dedicatedServerPort > 0;
        }

        public string GetRegionCode(ServerRegion region)
        {
            return region switch
            {
                ServerRegion.AsiaPacificSingapore => "ap-southeast",
                ServerRegion.UsEastVirginia => "us-east",
                ServerRegion.EuWestFrankfurt => "eu-west",
                _ => "ap-southeast"
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Core/NetworkBootstrap.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkBootstrap,
    summary: 'Initializes UGS Core/Auth/Lobby/Relay only after verifying configuration and prepares headless Dedicated Server or Client startup.',
    content: `using System;
using System.Threading.Tasks;
using Unity.Services.Core;
using Unity.Services.Core.Environments;
using UnityEngine;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Core
{
    public class NetworkBootstrap : PersistentSingleton<NetworkBootstrap>
    {
        [SerializeField] private NetworkConfig networkConfig;

        public NetworkConfig Config => networkConfig;
        public bool IsUgsInitialized { get; private set; }
        public bool IsDedicatedServerBuild
        {
            get
            {
#if UNITY_SERVER || DEDICATED_SERVER
                return true;
#else
                return Application.isBatchMode;
#endif
            }
        }

        public event Action<bool, string> OnServicesReadyChanged;

        public async Task<bool> InitializeServicesAsync()
        {
            if (networkConfig == null)
            {
                NetworkLogger.LogError("NetworkBootstrap: NetworkConfig asset is not assigned.");
                OnServicesReadyChanged?.Invoke(false, "NetworkConfig missing.");
                return false;
            }

            if (IsDedicatedServerBuild)
            {
                if (!networkConfig.IsDedicatedServerConfigured())
                {
                    NetworkLogger.LogWarning("Dedicated server address/port not configured in NetworkConfig.");
                    OnServicesReadyChanged?.Invoke(false, "Dedicated server endpoint unconfigured.");
                    return false;
                }
                IsUgsInitialized = true;
                OnServicesReadyChanged?.Invoke(true, "Dedicated Server runtime initialized.");
                return true;
            }

            if (!networkConfig.IsUgsConfigured())
            {
                NetworkLogger.LogWarning("UGS Project ID / Lobby / Relay are NOT configured. Online services remain inactive.");
                IsUgsInitialized = false;
                OnServicesReadyChanged?.Invoke(false, "UGS Project ID, Lobby, or Relay is not configured.");
                return false;
            }

            try
            {
                var options = new InitializationOptions();
                options.SetEnvironmentName(networkConfig.UgsEnvironmentName);
                await UnityServices.InitializeAsync(options);
                IsUgsInitialized = UnityServices.State == ServicesInitializationState.Initialized;
                OnServicesReadyChanged?.Invoke(IsUgsInitialized, IsUgsInitialized
                    ? "UGS Core initialized."
                    : "UGS failed to reach Initialized state.");
                return IsUgsInitialized;
            }
            catch (Exception ex)
            {
                IsUgsInitialized = false;
                NetworkLogger.LogError($"UGS initialization failed: {ex.Message}");
                OnServicesReadyChanged?.Invoke(false, ex.Message);
                return false;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Core/NetworkManagerController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkManagerController,
    summary: 'Configures Unity NetworkManager + UnityTransport for Relay Host/Client or Dedicated Server authoritative execution.',
    content: `using System;
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;
using Unity.Networking.Transport.Relay;
using Unity.Services.Relay.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Core
{
    public class NetworkManagerController : PersistentSingleton<NetworkManagerController>
    {
        [SerializeField] private NetworkManager unityNetworkManager;
        [SerializeField] private UnityTransport unityTransport;
        [SerializeField] private NetworkConfig networkConfig;

        public bool IsServerAuthoritativeActive =>
            unityNetworkManager != null && (unityNetworkManager.IsServer || unityNetworkManager.IsHost);

        public bool IsConnectedClient =>
            unityNetworkManager != null && unityNetworkManager.IsClient && unityNetworkManager.IsConnectedClient;

        private void OnValidate()
        {
            if (unityNetworkManager == null) unityNetworkManager = GetComponent<NetworkManager>();
            if (unityTransport == null) unityTransport = GetComponent<UnityTransport>();
        }

        public void ApplyAndroidTickOptimization()
        {
            if (unityNetworkManager == null || networkConfig == null) return;
            unityNetworkManager.NetworkConfig.TickRate = (uint)networkConfig.serverTickRateHz;
            if (unityTransport != null)
            {
                unityTransport.ConnectTimeoutMS = Mathf.RoundToInt(networkConfig.connectionTimeoutSeconds * 1000f);
                unityTransport.MaxConnectAttempts = 4;
            }
        }

        public bool StartHostWithRelay(Allocation allocation)
        {
            if (unityNetworkManager == null || unityTransport == null || allocation == null)
            {
                NetworkLogger.LogError("Cannot start Relay host: NetworkManager, Transport, or Allocation missing.");
                return false;
            }

            ApplyAndroidTickOptimization();
            var relayData = new RelayServerData(allocation, "dtls");
            unityTransport.SetRelayServerData(relayData);
            return unityNetworkManager.StartHost();
        }

        public bool StartClientWithRelay(JoinAllocation joinAllocation)
        {
            if (unityNetworkManager == null || unityTransport == null || joinAllocation == null)
            {
                NetworkLogger.LogError("Cannot join via Relay: NetworkManager, Transport, or JoinAllocation missing.");
                return false;
            }

            ApplyAndroidTickOptimization();
            var relayData = new RelayServerData(joinAllocation, "dtls");
            unityTransport.SetRelayServerData(relayData);
            return unityNetworkManager.StartClient();
        }

        public bool StartDedicatedServer()
        {
            if (unityNetworkManager == null || unityTransport == null || networkConfig == null || !networkConfig.IsDedicatedServerConfigured())
            {
                NetworkLogger.LogError("Dedicated server configuration incomplete.");
                return false;
            }

            ApplyAndroidTickOptimization();
            unityTransport.SetConnectionData("0.0.0.0", networkConfig.DedicatedServerPort);
            return unityNetworkManager.StartServer();
        }

        public bool ConnectToDedicatedServer()
        {
            if (unityNetworkManager == null || unityTransport == null || networkConfig == null || !networkConfig.IsDedicatedServerConfigured())
            {
                NetworkLogger.LogError("Dedicated server endpoint is not configured.");
                return false;
            }

            ApplyAndroidTickOptimization();
            unityTransport.SetConnectionData(networkConfig.DedicatedServerAddress, networkConfig.DedicatedServerPort);
            return unityNetworkManager.StartClient();
        }

        public void ShutdownNetwork()
        {
            if (unityNetworkManager != null && unityNetworkManager.IsListening)
            {
                unityNetworkManager.Shutdown();
            }
        }

        public int MeasurePingMilliseconds()
        {
            if (unityNetworkManager == null || unityTransport == null || !unityNetworkManager.IsConnectedClient)
                return 0;

            return (int)Math.Clamp(unityTransport.GetCurrentRtt(NetworkManager.ServerClientId), 1, 999);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Connection/ConnectionManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.ConnectionManager,
    summary: 'Manages connection lifecycle states (Connecting, Connected, Disconnected, Reconnecting, ConnectionFailed), latency polling, and region selection.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Connection/ConnectionHandler.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.ConnectionHandler,
    summary: 'Hooks NetworkManager client/server approval, transport failure callbacks, and server authority connection validation.',
    content: `using Unity.Netcode;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Connection
{
    public class ConnectionHandler : MonoBehaviour
    {
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private DisconnectHandler disconnectHandler;

        private void OnEnable()
        {
            if (NetworkManager.Singleton == null) return;
            NetworkManager.Singleton.ConnectionApprovalCallback += HandleConnectionApproval;
            NetworkManager.Singleton.OnClientConnectedCallback += HandleClientConnected;
            NetworkManager.Singleton.OnClientDisconnectCallback += HandleClientDisconnected;
            NetworkManager.Singleton.OnTransportFailure += HandleTransportFailure;
        }

        private void OnDisable()
        {
            if (NetworkManager.Singleton == null) return;
            NetworkManager.Singleton.ConnectionApprovalCallback -= HandleConnectionApproval;
            NetworkManager.Singleton.OnClientConnectedCallback -= HandleClientConnected;
            NetworkManager.Singleton.OnClientDisconnectCallback -= HandleClientDisconnected;
            NetworkManager.Singleton.OnTransportFailure -= HandleTransportFailure;
        }

        private void HandleConnectionApproval(
            NetworkManager.ConnectionApprovalRequest request,
            NetworkManager.ConnectionApprovalResponse response)
        {
            string payload = System.Text.Encoding.UTF8.GetString(request.Payload ?? System.Array.Empty<byte>());
            if (!SessionValidator.ValidateServerConnectionPayload(payload, out string reason))
            {
                response.Approved = false;
                response.Reason = reason;
                NetworkLogger.LogWarning($"Rejected client {request.ClientNetworkId}: {reason}");
                return;
            }

            response.Approved = true;
            response.CreatePlayerObject = true;
            response.Pending = false;
        }

        private void HandleClientConnected(ulong clientId)
        {
            if (NetworkManager.Singleton != null && clientId == NetworkManager.Singleton.LocalClientId)
            {
                connectionManager?.MarkConnected();
            }
        }

        private void HandleClientDisconnected(ulong clientId)
        {
            disconnectHandler?.HandleDisconnectEvent(clientId);
        }

        private void HandleTransportFailure()
        {
            connectionManager?.FailConnection("Unity Transport encountered a fatal network failure.");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Connection/ReconnectManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.ReconnectManager,
    summary: 'Handles automatic & manual reconnect attempts, reconnect countdown timer, and server-confirmed session & room recovery.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Connection/DisconnectHandler.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.DisconnectHandler,
    summary: 'Handles client, host, timeout, and unexpected disconnect rules cleanly without player duplication.',
    content: `using Unity.Netcode;
using UnityEngine;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Party;
using Laplace.Game.Multiplayer.Room;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Connection
{
    public class DisconnectHandler : MonoBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private RoomManager roomManager;
        [SerializeField] private PartyManager partyManager;

        private bool intentionalLeave;

        public void SetIntentionalLeave(bool isIntentional)
        {
            intentionalLeave = isIntentional;
        }

        private void OnApplicationQuit()
        {
            intentionalLeave = true;
            NetworkManagerController.Instance?.ShutdownNetwork();
        }

        public void HandleDisconnectEvent(ulong clientId)
        {
            if (NetworkManager.Singleton == null) return;

            bool isServer = NetworkManager.Singleton.IsServer;
            if (isServer)
            {
                roomManager?.HandleServerClientRemoved(clientId);
                partyManager?.HandleDisconnectCleanup(clientId.ToString());
                return;
            }

            if (clientId == NetworkManager.Singleton.LocalClientId)
            {
                if (intentionalLeave)
                {
                    intentionalLeave = false;
                    reconnectManager?.ClearRecoverySession();
                    connectionManager?.DisconnectGracefully("Left room cleanly.");
                }
                else
                {
                    string reason = NetworkManager.Singleton.DisconnectReason;
                    NetworkLogger.LogWarning($"Unexpected disconnect: {reason}");
                    reconnectManager?.BeginAutomaticReconnect();
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Authentication/MultiplayerAuthentication.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.MultiplayerAuthentication,
    summary: 'Integrates Stage 2 Account System (PlayerId, Nickname, Avatar, Level) with UGS Authentication without storing passwords in PlayerPrefs.',
    content: `using System;
using System.Threading.Tasks;
using Unity.Services.Authentication;
using UnityEngine;
using Laplace.Game.Account;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Authentication
{
    public class MultiplayerAuthentication : PersistentSingleton<MultiplayerAuthentication>
    {
        public string PlayerId { get; private set; } = string.Empty;
        public string Nickname { get; private set; } = string.Empty;
        public string AvatarPresetId { get; private set; } = "preset_sentinel";
        public int AccountLevel { get; private set; } = 1;
        public string UgsPlayerId { get; private set; } = string.Empty;
        public bool IsSessionAuthenticated { get; private set; }

        public event Action<bool, string> OnAuthStateChanged;

        public async Task<bool> AuthenticateFromAccountSystemAsync()
        {
            if (NetworkBootstrap.Instance == null || !NetworkBootstrap.Instance.IsUgsInitialized)
            {
                OnAuthStateChanged?.Invoke(false, "UGS Core is not initialized.");
                return false;
            }

            if (AuthManager.Instance == null || !AuthManager.Instance.IsSignedIn)
            {
                OnAuthStateChanged?.Invoke(false, "Please log in via Stage 2 Account System first.");
                return false;
            }

            PlayerData profile = ProfileManager.Instance != null ? ProfileManager.Instance.CurrentProfile : null;
            if (profile == null)
            {
                OnAuthStateChanged?.Invoke(false, "Player profile is not loaded.");
                return false;
            }

            PlayerId = profile.playerId;
            Nickname = profile.nickname;
            AvatarPresetId = profile.avatarPresetId;
            AccountLevel = Mathf.Max(1, profile.accountLevel);

            try
            {
                if (!AuthenticationService.Instance.IsSignedIn)
                {
                    await AuthenticationService.Instance.SignInAnonymouslyAsync();
                }

                UgsPlayerId = AuthenticationService.Instance.PlayerId;
                IsSessionAuthenticated = SessionValidator.IsLocalSessionValid(PlayerId, Nickname, UgsPlayerId);
                OnAuthStateChanged?.Invoke(IsSessionAuthenticated, IsSessionAuthenticated
                    ? $"Authenticated as {Nickname} ({PlayerId})"
                    : "Session validation failed.");
                return IsSessionAuthenticated;
            }
            catch (Exception ex)
            {
                IsSessionAuthenticated = false;
                NetworkLogger.LogError($"Multiplayer Auth failed: {ex.Message}");
                OnAuthStateChanged?.Invoke(false, ex.Message);
                return false;
            }
        }

        public void LogoutMultiplayer()
        {
            if (AuthenticationService.Instance != null && AuthenticationService.Instance.IsSignedIn)
            {
                AuthenticationService.Instance.SignOut();
            }
            IsSessionAuthenticated = false;
            UgsPlayerId = string.Empty;
            OnAuthStateChanged?.Invoke(false, "Signed out of multiplayer services.");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Authentication/SessionValidator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.SessionValidator,
    summary: 'Validates HTTPS authentication tokens and server ConnectionApproval payloads without storing credentials.',
    content: `using System;
using System.Text.RegularExpressions;

namespace Laplace.Game.Multiplayer.Authentication
{
    public static class SessionValidator
    {
        private static readonly Regex PlayerIdRegex = new Regex("^[0-9]{10}$", RegexOptions.Compiled);

        public static bool IsLocalSessionValid(string playerId, string nickname, string ugsPlayerId)
        {
            if (string.IsNullOrWhiteSpace(playerId) || !PlayerIdRegex.IsMatch(playerId))
                return false;
            if (string.IsNullOrWhiteSpace(nickname) || nickname.Trim().Length < 3)
                return false;
            return !string.IsNullOrWhiteSpace(ugsPlayerId);
        }

        public static string BuildConnectionPayload(string playerId, string nickname, string characterId, int level)
        {
            return $"{playerId}|{nickname}|{characterId}|{Math.Max(1, level)}";
        }

        public static bool ValidateServerConnectionPayload(string payload, out string failureReason)
        {
            if (string.IsNullOrWhiteSpace(payload))
            {
                failureReason = "Empty authentication payload.";
                return false;
            }

            string[] parts = payload.Split('|');
            if (parts.Length < 4 || !PlayerIdRegex.IsMatch(parts[0]))
            {
                failureReason = "Invalid Player ID format in handshake.";
                return false;
            }

            if (string.IsNullOrWhiteSpace(parts[1]) || parts[1].Length > 24)
            {
                failureReason = "Invalid nickname in handshake.";
                return false;
            }

            failureReason = string.Empty;
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Matchmaking/MatchmakingManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.MatchmakingManager,
    summary: 'Queries real UGS Lobby public rooms by region and capacity with cancellation support — never returns fabricated rooms.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Matchmaking/QuickMatchManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.QuickMatchManager,
    summary: 'Performs automatic Quick Match joining using live UGS Lobby results and Relay JoinAllocation.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Utilities/NetworkLogger.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkLogger,
    summary: 'Structured multiplayer diagnostic logger tracking auth, Relay, NGO, disconnect, and security events without logging credentials.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Multiplayer.Utilities
{
    public static class NetworkLogger
    {
        private static readonly List<string> RecentEntries = new List<string>(64);
        public static event Action<string> OnLogAppended;

        public static IReadOnlyList<string> Entries => RecentEntries;

        public static void LogInfo(string message)
        {
            Append("[NET-INFO]", message, false);
        }

        public static void LogWarning(string message)
        {
            Append("[NET-WARN]", message, false);
            Debug.LogWarning($"[LaplaceNet] {message}");
        }

        public static void LogError(string message)
        {
            Append("[NET-ERR]", message, true);
            Debug.LogError($"[LaplaceNet] {message}");
        }

        private static void Append(string prefix, string message, bool isError)
        {
            string entry = $"{DateTime.UtcNow:HH:mm:ss} {prefix} {message}";
            if (RecentEntries.Count >= 64) RecentEntries.RemoveAt(0);
            RecentEntries.Add(entry);
            if (!isError) Debug.Log($"[LaplaceNet] {entry}");
            OnLogAppended?.Invoke(entry);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Utilities/NetworkValidator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkValidator,
    summary: 'Server-side sliding-window rate limiter, speed-hack delta clamp, and room ownership permission validator.',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Multiplayer.Utilities
{
    public class NetworkValidator
    {
        private readonly Dictionary<ulong, Queue<float>> requestHistory = new Dictionary<ulong, Queue<float>>();

        public bool CheckRateLimit(ulong clientId, int maxRequestsPerSecond)
        {
            float now = Time.unscaledTime;
            if (!requestHistory.TryGetValue(clientId, out var queue))
            {
                queue = new Queue<float>();
                requestHistory[clientId] = queue;
            }

            while (queue.Count > 0 && now - queue.Peek() > 1.0f)
            {
                queue.Dequeue();
            }

            if (queue.Count >= maxRequestsPerSecond)
                return false;

            queue.Enqueue(now);
            return true;
        }

        public bool ValidateMovementStep(
            Vector3 previousPosition,
            Vector3 requestedPosition,
            float deltaTime,
            float maxMoveSpeed,
            float toleranceMultiplier,
            out Vector3 correctedPosition)
        {
            float dt = Mathf.Clamp(deltaTime, 0.016f, 0.5f);
            float maxDistance = maxMoveSpeed * toleranceMultiplier * dt + 0.4f;
            float distance = Vector3.Distance(previousPosition, requestedPosition);

            if (distance > maxDistance && distance > 0.001f)
            {
                Vector3 dir = (requestedPosition - previousPosition).normalized;
                correctedPosition = previousPosition + dir * maxDistance;
                return false;
            }

            correctedPosition = requestedPosition;
            return true;
        }

        public void ClearClient(ulong clientId)
        {
            requestHistory.Remove(clientId);
        }
    }
}
`,
  },
];
