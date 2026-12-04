using Laplace.Game.Account;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// UI Controller for the Register Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RegisterUI : MonoBehaviour
    {
        [SerializeField] private GameObject registerPanel;
        [SerializeField] private InputField usernameInput;
        [SerializeField] private InputField emailInput;
        [SerializeField] private InputField passwordInput;
        [SerializeField] private InputField confirmPasswordInput;
        [SerializeField] private Button registerButton;
        [SerializeField] private Button backToLoginButton;
        [SerializeField] private Text feedbackText;

        [Header("Shared Controllers")]
        [SerializeField] private AccountLoadingUI loadingUI;
        [SerializeField] private LoginUI loginUI;
        [SerializeField] private VerificationUI verificationUI;

        private void Awake()
        {
            if (registerButton != null) registerButton.onClick.AddListener(HandleRegisterClicked);
            if (backToLoginButton != null) backToLoginButton.onClick.AddListener(SwitchToLogin);
        }

        public void ShowPanel()
        {
            if (registerPanel != null) registerPanel.SetActive(true);
            SetFeedback(string.Empty, false);
        }

        public void HidePanel()
        {
            if (registerPanel != null) registerPanel.SetActive(false);
        }

        private void SwitchToLogin()
        {
            HidePanel();
            if (loginUI != null) loginUI.ShowLoginPanel();
        }

        private async void HandleRegisterClicked()
        {
            SetFeedback(string.Empty, false);
            if (loadingUI != null) loadingUI.Show("Mendaftarkan akun & membuat Player ID...");
            if (registerButton != null) registerButton.interactable = false;

            AuthResult result = await RegisterManager.Instance.RegisterAsync(
                usernameInput != null ? usernameInput.text : string.Empty,
                emailInput != null ? emailInput.text : string.Empty,
                passwordInput != null ? passwordInput.text : string.Empty,
                confirmPasswordInput != null ? confirmPasswordInput.text : string.Empty
            );

            if (loadingUI != null) loadingUI.Hide();
            if (registerButton != null) registerButton.interactable = true;

            SetFeedback(result.Message, !result.Success);
            if (!result.Success)
            {
                return;
            }

            HidePanel();
            if (verificationUI != null)
            {
                verificationUI.ShowPanel();
            }
        }

        private void SetFeedback(string message, bool isError)
        {
            if (feedbackText == null) return;
            feedbackText.text = message ?? string.Empty;
            feedbackText.color = isError
                ? new Color(0.94f, 0.33f, 0.31f, 1f)
                : new Color(0.29f, 0.87f, 0.50f, 1f);
        }
    }
}
