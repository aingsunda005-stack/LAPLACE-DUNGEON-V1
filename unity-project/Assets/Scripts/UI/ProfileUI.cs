using Laplace.Game.Account;
using Laplace.Game.Level;
using Laplace.Game.Profile;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// UI Controller for the Player Profile Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ProfileUI : MonoBehaviour
    {
        [Header("Root & Confirmation Dialog")]
        [SerializeField] private GameObject profilePanel;
        [SerializeField] private GameObject logoutConfirmDialog;

        [Header("Profile Fields")]
        [SerializeField] private Image avatarImage;
        [SerializeField] private Sprite defaultAvatarSprite;
        [SerializeField] private Text nicknameText;
        [SerializeField] private Text playerIdText;
        [SerializeField] private Text levelText;
        [SerializeField] private Text expText;
        [SerializeField] private Slider expProgressBar;
        [SerializeField] private Text emailText;
        [SerializeField] private Text registrationDateText;
        [SerializeField] private Text verificationStatusText;
        [SerializeField] private Text feedbackText;

        [Header("Edit Nickname")]
        [SerializeField] private InputField nicknameEditInput;
        [SerializeField] private Button saveNicknameButton;

        [Header("Actions")]
        [SerializeField] private Button copyPlayerIdButton;
        [SerializeField] private Button refreshProfileButton;
        [SerializeField] private Button requestLogoutButton;
        [SerializeField] private Button confirmLogoutButton;
        [SerializeField] private Button cancelLogoutButton;

        [Header("Shared Controllers")]
        [SerializeField] private AccountLoadingUI loadingUI;
        [SerializeField] private LoginUI loginUI;

        private void Awake()
        {
            if (copyPlayerIdButton != null) copyPlayerIdButton.onClick.AddListener(HandleCopyPlayerId);
            if (saveNicknameButton != null) saveNicknameButton.onClick.AddListener(HandleSaveNickname);
            if (refreshProfileButton != null) refreshProfileButton.onClick.AddListener(HandleRefreshProfile);
            if (requestLogoutButton != null) requestLogoutButton.onClick.AddListener(() => SetLogoutDialog(true));
            if (confirmLogoutButton != null) confirmLogoutButton.onClick.AddListener(HandleConfirmLogout);
            if (cancelLogoutButton != null) cancelLogoutButton.onClick.AddListener(() => SetLogoutDialog(false));
        }

        private void OnEnable()
        {
            ProfileManager.Instance.OnProfileUpdated += BindProfile;
            if (ProfileManager.Instance.CurrentProfile != null)
            {
                BindProfile(ProfileManager.Instance.CurrentProfile);
            }
        }

        private void OnDisable()
        {
            if (ProfileManager.HasInstance)
            {
                ProfileManager.Instance.OnProfileUpdated -= BindProfile;
            }
        }

        public void ShowPanel()
        {
            if (profilePanel != null) profilePanel.SetActive(true);
            SetLogoutDialog(false);
            BindProfile(ProfileManager.Instance.CurrentProfile);
        }

        public void HidePanel()
        {
            if (profilePanel != null) profilePanel.SetActive(false);
            SetLogoutDialog(false);
        }

        public void SelectPresetAvatar(string presetId)
        {
            SavePresetAvatarAsync(presetId);
        }

        private async void SavePresetAvatarAsync(string presetId)
        {
            if (loadingUI != null) loadingUI.Show("Menyimpan preset avatar...");
            var (success, message) = await AvatarManager.Instance.SelectPresetAvatarAsync(presetId);
            if (loadingUI != null) loadingUI.Hide();
            SetFeedback(message, !success);
        }

        private void BindProfile(PlayerData profile)
        {
            if (profile == null) return;

            if (nicknameText != null) nicknameText.text = profile.Nickname;
            if (nicknameEditInput != null) nicknameEditInput.text = profile.Nickname;
            if (playerIdText != null) playerIdText.text = $"Player ID: {profile.PlayerId}";
            if (emailText != null) emailText.text = profile.Email;
            if (verificationStatusText != null)
            {
                verificationStatusText.text = profile.EmailVerified ? "Verified" : "Unverified";
            }

            if (registrationDateText != null)
            {
                registrationDateText.text = profile.RegistrationDateUtc == default
                    ? "-"
                    : profile.RegistrationDateUtc.ToLocalTime().ToString("dd MMM yyyy");
            }

            int level = AccountLevelManager.Instance.CurrentLevel;
            int currentExp = AccountLevelManager.Instance.CurrentExp;
            int nextExp = AccountLevelManager.Instance.NextLevelExp;

            if (levelText != null) levelText.text = $"Level {level}";
            if (expText != null) expText.text = $"{currentExp} / {nextExp} EXP (Total: {AccountLevelManager.Instance.TotalExp})";
            if (expProgressBar != null) expProgressBar.value = AccountLevelManager.Instance.ProgressRatio;

            if (avatarImage != null)
            {
                StartCoroutine(AvatarManager.Instance.LoadAvatarSpriteCoroutine(
                    profile.AvatarUrl,
                    defaultAvatarSprite,
                    sprite =>
                    {
                        if (avatarImage != null) avatarImage.sprite = sprite;
                    }
                ));
            }
        }

        private void HandleCopyPlayerId()
        {
            PlayerData profile = ProfileManager.Instance.CurrentProfile;
            if (profile == null) return;
            PlayerIDManager.Instance.CopyPlayerIdToClipboard(profile.PlayerId);
            SetFeedback($"Player ID {profile.PlayerId} disalin ke clipboard.", false);
        }

        private async void HandleSaveNickname()
        {
            string nextNickname = nicknameEditInput != null ? nicknameEditInput.text : string.Empty;
            if (loadingUI != null) loadingUI.Show("Memperbarui Nickname...");
            var (success, message) = await NicknameManager.Instance.UpdateNicknameAsync(nextNickname);
            if (loadingUI != null) loadingUI.Hide();
            SetFeedback(message, !success);
        }

        private async void HandleRefreshProfile()
        {
            if (loadingUI != null) loadingUI.Show("Mengambil data profil terbaru dari server...");
            await ProfileManager.Instance.RefreshCurrentProfileAsync();
            if (loadingUI != null) loadingUI.Hide();
            SetFeedback("Profil diperbarui dari server.", false);
        }

        private void HandleConfirmLogout()
        {
            LogoutManager.Instance.Logout();
            HidePanel();
            if (loginUI != null) loginUI.ShowLoginPanel();
        }

        private void SetLogoutDialog(bool visible)
        {
            if (logoutConfirmDialog != null) logoutConfirmDialog.SetActive(visible);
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
