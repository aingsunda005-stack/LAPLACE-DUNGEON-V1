using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Matchmaking;

namespace Laplace.Game.Multiplayer.UI
{
    public class MultiplayerUIController : MonoBehaviour
    {
        [SerializeField] private GameObject loginPanel;
        [SerializeField] private GameObject lobbyHubPanel;
        [SerializeField] private GameObject matchmakingPanel;
        [SerializeField] private TMP_Text playerSummaryText;
        [SerializeField] private TMP_Text matchmakingStatusText;
        [SerializeField] private Button quickMatchButton;

        private async void Start()
        {
            if (quickMatchButton != null)
            {
                quickMatchButton.onClick.AddListener(OnQuickMatchClicked);
            }

            if (MultiplayerAuthentication.Instance != null)
            {
                MultiplayerAuthentication.Instance.OnAuthStateChanged += HandleAuthChanged;
                await MultiplayerAuthentication.Instance.AuthenticateFromAccountSystemAsync();
            }
        }

        private void HandleAuthChanged(bool authenticated, string message)
        {
            if (loginPanel != null) loginPanel.SetActive(!authenticated);
            if (lobbyHubPanel != null) lobbyHubPanel.SetActive(authenticated);

            if (authenticated && playerSummaryText != null && MultiplayerAuthentication.Instance != null)
            {
                var auth = MultiplayerAuthentication.Instance;
                playerSummaryText.text = $"{auth.Nickname} · ID {auth.PlayerId} · Lv.{auth.AccountLevel}";
            }
        }

        private async void OnQuickMatchClicked()
        {
            if (matchmakingPanel != null) matchmakingPanel.SetActive(true);
            var qm = FindObjectOfType<QuickMatchManager>();
            if (qm != null)
            {
                bool joined = await qm.StartQuickMatchAsync();
                if (matchmakingStatusText != null)
                    matchmakingStatusText.text = joined ? "Match joined!" : "No open public room found.";
            }
        }
    }
}
