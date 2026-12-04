using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Connection;

namespace Laplace.Game.Multiplayer.UI
{
    public class ConnectionUIController : MonoBehaviour
    {
        [SerializeField] private TMP_Text statusLabel;
        [SerializeField] private TMP_Text pingLabel;
        [SerializeField] private GameObject reconnectOverlay;
        [SerializeField] private TMP_Text reconnectTimerText;
        [SerializeField] private GameObject disconnectPopup;
        [SerializeField] private Button manualReconnectButton;

        private void Start()
        {
            if (ConnectionManager.Instance != null)
            {
                ConnectionManager.Instance.OnStatusChanged += HandleStatusChanged;
                ConnectionManager.Instance.OnPingUpdated += HandlePingUpdated;
            }

            var reconnect = FindObjectOfType<ReconnectManager>();
            if (reconnect != null)
            {
                reconnect.OnReconnectTimerTick += sec =>
                {
                    if (reconnectTimerText != null) reconnectTimerText.text = $"Reconnecting ({sec:F0}s)...";
                };
                manualReconnectButton?.onClick.AddListener(() => _ = reconnect.TryReconnectAsync());
            }
        }

        private void HandleStatusChanged(ConnectionStatus status, string message)
        {
            if (statusLabel != null) statusLabel.text = $"{status}: {message}";
            if (reconnectOverlay != null) reconnectOverlay.SetActive(status == ConnectionStatus.Reconnecting);
            if (disconnectPopup != null) disconnectPopup.SetActive(status == ConnectionStatus.ConnectionFailed);
        }

        private void HandlePingUpdated(int pingMs)
        {
            if (pingLabel != null) pingLabel.text = $"{pingMs} ms";
        }
    }
}
