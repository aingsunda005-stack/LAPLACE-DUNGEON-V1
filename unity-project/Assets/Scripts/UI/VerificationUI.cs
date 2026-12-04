using Laplace.Game.Account;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// UI Controller for the Email Verification Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class VerificationUI : MonoBehaviour
    {
        [SerializeField] private GameObject verificationPanel;
        [SerializeField] private Text emailAddressText;
        [SerializeField] private Text statusBadgeText;
        [SerializeField] private Text feedbackText;
        [SerializeField] private Button resendButton;
        [SerializeField] private Button checkVerificationButton;
        [SerializeField] private Button logoutButton;

        [Header("Shared Controllers")]
        [SerializeField] private AccountLoadingUI loadingUI;
        [SerializeField] private LoginUI loginUI;
        [SerializeField] private ProfileUI profileUI;

        private void Awake()
        {
            if (resendButton != null) resendButton.onClick.AddListener(HandleResendClicked);
            if (checkVerificationButton != null) checkVerificationButton.onClick.AddListener(HandleCheckClicked);
            if (logoutButton != null) logoutButton.onClick.AddListener(HandleLogoutClicked);
        }

        public void ShowPanel()
        {
            if (verificationPanel != null) verificationPanel.SetActive(true);
            var user = AuthManager.Instance.CurrentUser;
            if (emailAddressText != null)
            {
                emailAddressText.text = user != null ? user.Email : "-";
            }

            if (statusBadgeText != null)
            {
                bool verified = user != null && user.IsEmailVerified;
                statusBadgeText.text = verified ? "Status: Verified" : "Status: Unverified";
            }

            SetFeedback("Buka inbox email Anda dan klik tautan verifikasi, lalu tekan Check Verification.", false);
        }

        public void HidePanel()
        {
            if (verificationPanel != null) verificationPanel.SetActive(false);
        }

        private async void HandleResendClicked()
        {
            if (loadingUI != null) loadingUI.Show("Mengirim ulang email verifikasi...");
            AuthResult result = await AccountVerification.Instance.ResendVerificationEmailAsync();
            if (loadingUI != null) loadingUI.Hide();
            SetFeedback(result.Message, !result.Success);
        }

        private async void HandleCheckClicked()
        {
            if (loadingUI != null) loadingUI.Show("Memeriksa status verifikasi resmi Firebase...");
            AuthResult result = await AccountVerification.Instance.RefreshAndCheckVerificationAsync();
            if (loadingUI != null) loadingUI.Hide();
            SetFeedback(result.Message, !result.Success);

            if (result.Success && result.NextScreen == AuthDestination.Profile)
            {
                HidePanel();
                if (profileUI != null) profileUI.ShowPanel();
            }
        }

        private void HandleLogoutClicked()
        {
            LogoutManager.Instance.Logout();
            HidePanel();
            if (loginUI != null) loginUI.ShowLoginPanel();
        }

        private void SetFeedback(string message, bool isError)
        {
            if (feedbackText == null) return;
            feedbackText.text = message ?? string.Empty;
            feedbackText.color = isError
                ? new Color(0.94f, 0.33f, 0.31f, 1f)
                : new Color(0.75f, 0.82f, 0.92f, 1f);
        }
    }
}
