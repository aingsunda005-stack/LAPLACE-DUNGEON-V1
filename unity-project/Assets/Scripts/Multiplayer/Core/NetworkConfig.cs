using UnityEngine;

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
