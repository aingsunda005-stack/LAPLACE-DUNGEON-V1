using System;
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
