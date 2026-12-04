using Unity.Netcode;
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
