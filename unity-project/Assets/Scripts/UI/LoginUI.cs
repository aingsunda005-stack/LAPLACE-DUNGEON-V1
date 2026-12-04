using Laplace.Game.Account;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// UI Controller for the Login Screen and Forgot Password Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LoginUI : MonoBehaviour
    {
        [Header("Panels")]
        [SerializeField] private GameObject loginPanel;
        [SerializeField] private GameObject forgotPasswordPanel;

        [Header("Login Inputs")]
        [SerializeField] private InputField identifierInput;
        [SerializeField] private InputField passwordInput;
        [SerializeField] private Toggle rememberSessionToggle;
        [SerializeField] private Button togglePasswordVisibilityButton;
        [SerializeField] private Text passwordToggleLabel;
        [SerializeField] private Button loginButton;
        [SerializeField] private Button openForgotPasswordButton;
        [SerializeField] private Button openRegisterButton;
        [SerializeField] private Text feedbackText;

        [Header("Forgot Password Inputs")]
        [SerializeField] private InputField resetEmailInput;
        [SerializeField] private Button sendResetButton;
        [SerializeField] private Button backToLoginButton;
        [SerializeField] private Text resetFeedbackText;

        [Header("Shared Controllers")]
        [SerializeField] private AccountLoadingUI loadingUI;
        [SerializeField] private RegisterUI registerUI;
        [SerializeField] private VerificationUI verificationUI;
        [SerializeField] private ProfileUI profileUI;

        private bool _isPasswordVisible;

        private void Awake()
        {
            if (loginButton != null) loginButton.onClick.AddListener(HandleLoginClicked);
            if (togglePasswordVisibilityButton != null) togglePasswordVisibilityButton.onClick.AddListener(TogglePasswordVisibility);
            if (openForgotPasswordButton != null) openForgotPasswordButton.onClick.AddListener(ShowForgotPasswordPanel);
            if (openRegisterButton != null) openRegisterButton.onClick.AddListener(SwitchToRegister);
            if (sendResetButton != null) sendResetButton.onClick.AddListener(HandleSendResetClicked);
            if (backToLoginButton != null) backToLoginButton.onClick.AddListener(ShowLoginPanel);
        }

        private void OnEnable()
        {
            if (rememberSessionToggle != null)
            {
                rememberSessionToggle.isOn = SessionManager.Instance.RememberSession;
            }
        }

        public void ShowLoginPanel()
        {
            if (loginPanel != null) loginPanel.SetActive(true);
            if (forgotPasswordPanel != null) forgotPasswordPanel.SetActive(false);
            if (registerUI != null) registerUI.HidePanel();
            if (verificationUI != null) verificationUI.HidePanel();
            if (profileUI != null) profileUI.HidePanel();
        }

        public void HidePanel()
        {
            if (loginPanel != null) loginPanel.SetActive(false);
            if (forgotPasswordPanel != null) forgotPasswordPanel.SetActive(false);
        }

        private void ShowForgotPasswordPanel()
        {
            if (loginPanel != null) loginPanel.SetActive(false);
            if (forgotPasswordPanel != null) forgotPasswordPanel.SetActive(true);
            SetFeedback(resetFeedbackText, string.Empty, false);
        }

        private void SwitchToRegister()
        {
            HidePanel();
            if (registerUI != null) registerUI.ShowPanel();
        }

        private void TogglePasswordVisibility()
        {
            _isPasswordVisible = !_isPasswordVisible;
            if (passwordInput != null)
            {
                passwordInput.contentType = _isPasswordVisible
                    ? InputField.ContentType.Standard
                    : InputField.ContentType.Password;
                passwordInput.ForceLabelUpdate();
            }

            if (passwordToggleLabel != null)
            {
                passwordToggleLabel.text = _isPasswordVisible ? "Hide" : "Show";
            }
        }

        private async void HandleLoginClicked()
        {
            SetFeedback(feedbackText, string.Empty, false);
            if (loadingUI != null) loadingUI.Show("Memverifikasi kredensial...");
            if (loginButton != null) loginButton.interactable = false;

            string identifier = identifierInput != null ? identifierInput.text : string.Empty;
            string password = passwordInput != null ? passwordInput.text : string.Empty;
            bool remember = rememberSessionToggle != null && rememberSessionToggle.isOn;

            AuthResult result = await LoginManager.Instance.LoginAsync(identifier, password, remember);

            if (loadingUI != null) loadingUI.Hide();
            if (loginButton != null) loginButton.interactable = true;

            SetFeedback(feedbackText, result.Message, !result.Success);
            if (!result.Success)
            {
                return;
            }

            HidePanel();
            if (result.NextScreen == AuthDestination.EmailVerification && verificationUI != null)
            {
                verificationUI.ShowPanel();
            }
            else if (result.NextScreen == AuthDestination.Profile && profileUI != null)
            {
                profileUI.ShowPanel();
            }
        }

        private async void HandleSendResetClicked()
        {
            if (loadingUI != null) loadingUI.Show("Mengirim email reset password...");
            if (sendResetButton != null) sendResetButton.interactable = false;

            string email = resetEmailInput != null ? resetEmailInput.text : string.Empty;
            AuthResult result = await LoginManager.Instance.SendPasswordResetAsync(email);

            if (loadingUI != null) loadingUI.Hide();
            if (sendResetButton != null) sendResetButton.interactable = true;

            SetFeedback(resetFeedbackText, result.Message, !result.Success);
        }

        private static void SetFeedback(Text target, string msg, bool isError)
        {
            if (target == null) return;
            target.text = msg ?? string.Empty;
            target.color = isError
                ? new Color(0.94f, 0.33f, 0.31f, 1f)
                : new Color(0.29f, 0.87f, 0.50f, 1f);
        }
    }
}
