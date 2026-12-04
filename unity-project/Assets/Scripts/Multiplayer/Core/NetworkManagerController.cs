using System;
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
