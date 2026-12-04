using Unity.Netcode;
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
