import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE2_PROFILE_LEVEL_UI_GUIDS = {
  PlayerData: 'd4000000000000000000000000000010',
  PlayerIDManager: 'd4000000000000000000000000000011',
  NicknameManager: 'd4000000000000000000000000000012',
  AvatarManager: 'd4000000000000000000000000000013',
  ProfileManager: 'd4000000000000000000000000000014',
  AccountLevelManager: 'd4000000000000000000000000000015',
  AccountEXPManager: 'd4000000000000000000000000000016',
  AccountLoadingUI: 'd4000000000000000000000000000017',
  LoginUI: 'd4000000000000000000000000000018',
  RegisterUI: 'd4000000000000000000000000000019',
  VerificationUI: 'd4000000000000000000000000000020',
  ProfileUI: 'd4000000000000000000000000000021',
} as const;

export const UNITY_STAGE2_PROFILE_LEVEL_UI_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // PROFILE
  // =========================================================================
  {
    path: 'Assets/Scripts/Profile/PlayerData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.PlayerData,
    summary: 'Serializable player account model mapped directly to Cloud Firestore users/{uid} documents.',
    content: `using System;
using Firebase.Firestore;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Represents a player's online account profile synchronized with Firestore users/{uid}.
    /// </summary>
    [Serializable]
    public sealed class PlayerData
    {
        public string Uid;
        public string PlayerId;
        public string Username;
        public string Nickname;
        public string Email;
        public string AvatarUrl;
        public string AvatarPresetId;
        public int AccountLevel;
        public int AccountExp;
        public int TotalExp;
        public bool EmailVerified;
        public DateTime RegistrationDateUtc;
        public DateTime UpdatedAtUtc;

        public static PlayerData FromFirestore(DocumentSnapshot snapshot)
        {
            if (snapshot == null || !snapshot.Exists)
            {
                return null;
            }

            var data = new PlayerData
            {
                Uid = snapshot.TryGetValue("uid", out string uid) ? uid : snapshot.Id,
                PlayerId = snapshot.TryGetValue("playerId", out string pid) ? pid : string.Empty,
                Username = snapshot.TryGetValue("username", out string uname) ? uname : string.Empty,
                Nickname = snapshot.TryGetValue("nickname", out string nick) ? nick : string.Empty,
                Email = snapshot.TryGetValue("email", out string email) ? email : string.Empty,
                AvatarUrl = snapshot.TryGetValue("avatarUrl", out string avatar) ? avatar : string.Empty,
                AvatarPresetId = snapshot.TryGetValue("avatarPresetId", out string preset) ? preset : "preset_sentinel",
                AccountLevel = snapshot.TryGetValue("accountLevel", out long lvl) ? (int)lvl : 1,
                AccountExp = snapshot.TryGetValue("accountExp", out long exp) ? (int)exp : 0,
                TotalExp = snapshot.TryGetValue("totalExp", out long total) ? (int)total : 0,
                EmailVerified = snapshot.TryGetValue("emailVerified", out bool verified) && verified
            };

            if (snapshot.TryGetValue("registrationDate", out Timestamp regTs))
            {
                data.RegistrationDateUtc = regTs.ToDateTime();
            }

            if (snapshot.TryGetValue("updatedAt", out Timestamp updTs))
            {
                data.UpdatedAtUtc = updTs.ToDateTime();
            }

            return data;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Profile/PlayerIDManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.PlayerIDManager,
    summary: 'Generates collision-checked 10-digit unique Player IDs (e.g. 1000012458) and provides clipboard copy.',
    content: `using System;
using System.Security.Cryptography;
using System.Threading.Tasks;
using Laplace.Game.Database;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Generates unique 10-digit immutable Player IDs validated against Firestore /playerIds/{id},
    /// and exposes clipboard copy functionality.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class PlayerIDManager : PersistentSingleton<PlayerIDManager>
    {
        private const int MaxGenerationAttempts = 8;

        public async Task<string> GenerateUniquePlayerIdAsync()
        {
            for (int attempt = 0; attempt < MaxGenerationAttempts; attempt++)
            {
                string candidate = GenerateTenDigitCandidate();
                bool available = await FirestoreManager.Instance.IsPlayerIdAvailableAsync(candidate);
                if (available)
                {
                    return candidate;
                }
            }

            throw new InvalidOperationException("Gagal menghasilkan Player ID unik setelah beberapa percobaan.");
        }

        public void CopyPlayerIdToClipboard(string playerId)
        {
            if (string.IsNullOrEmpty(playerId))
            {
                return;
            }

            GUIUtility.systemCopyBuffer = playerId;
        }

        private static string GenerateTenDigitCandidate()
        {
            byte[] bytes = new byte[4];
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(bytes);
            }

            uint raw = BitConverter.ToUInt32(bytes, 0);
            uint suffix = raw % 900000000u;
            long value = 1000000000L + suffix;
            return value.ToString();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Profile/NicknameManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.NicknameManager,
    summary: 'Validates nickname length & banned characters, checks uniqueness in Firestore, and updates nickname atomically.',
    content: `using System;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Database;
using Laplace.Game.Utilities;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Validates nickname format, filters forbidden terms/characters, verifies uniqueness,
    /// and updates nickname atomically in Cloud Firestore.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class NicknameManager : PersistentSingleton<NicknameManager>
    {
        public const int MinLength = 3;
        public const int MaxLength = 20;

        private static readonly Regex AllowedNicknameRegex =
            new Regex(@"^[a-zA-Z0-9_\- ]{3,20}$", RegexOptions.Compiled);

        private static readonly string[] BlockedWords =
        {
            "admin", "moderator", "system", "gm_", "support"
        };

        public static string ValidateNickname(string nickname)
        {
            string trimmed = (nickname ?? string.Empty).Trim();
            if (trimmed.Length < MinLength || trimmed.Length > MaxLength)
            {
                return $"Nickname harus antara {MinLength} hingga {MaxLength} karakter.";
            }

            if (!AllowedNicknameRegex.IsMatch(trimmed))
            {
                return "Nickname hanya boleh huruf, angka, spasi, '-' atau '_'.";
            }

            string lower = trimmed.ToLowerInvariant();
            foreach (string word in BlockedWords)
            {
                if (lower.Contains(word))
                {
                    return "Nickname mengandung kata yang tidak diperbolehkan.";
                }
            }

            return string.Empty;
        }

        public async Task<(bool success, string message)> UpdateNicknameAsync(string newNickname)
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return (false, "Anda harus login terlebih dahulu.");
            }

            if (!AuthManager.Instance.IsEmailVerified)
            {
                return (false, "Verifikasi email Anda sebelum mengubah Nickname.");
            }

            string validationError = ValidateNickname(newNickname);
            if (!string.IsNullOrEmpty(validationError))
            {
                return (false, validationError);
            }

            string trimmed = newNickname.Trim();
            PlayerData current = ProfileManager.Instance.CurrentProfile;
            if (current != null && string.Equals(current.Nickname, trimmed, StringComparison.Ordinal))
            {
                return (false, "Nickname baru sama dengan Nickname saat ini.");
            }

            try
            {
                bool sameLower = current != null &&
                    string.Equals(current.Nickname, trimmed, StringComparison.OrdinalIgnoreCase);

                if (!sameLower)
                {
                    bool available = await FirestoreManager.Instance.IsNicknameAvailableAsync(trimmed);
                    if (!available)
                    {
                        return (false, "Nickname sudah digunakan pemain lain.");
                    }
                }

                await FirestoreManager.Instance.UpdateNicknameAtomicAsync(
                    AuthManager.Instance.CurrentUser.UserId,
                    current?.Nickname,
                    trimmed
                );

                await ProfileManager.Instance.LoadProfileAsync(AuthManager.Instance.CurrentUser.UserId);
                return (true, "Nickname berhasil diperbarui.");
            }
            catch (Exception ex)
            {
                return (false, $"Gagal memperbarui Nickname: {ex.Message}");
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Profile/AvatarManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.AvatarManager,
    summary: 'Manages default/preset avatars, Android gallery file validation, preview Texture2D loading, Firebase Storage upload, and remote avatar caching.',
    content: `using System;
using System.Collections;
using System.IO;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Database;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.Networking;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Handles preset avatars, Android gallery image validation & preview,
    /// Firebase Storage upload, and HTTPS Texture2D download with fallback sprite support.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AvatarManager : PersistentSingleton<AvatarManager>
    {
        public Texture2D PendingPreviewTexture { get; private set; }
        public byte[] PendingUploadBytes { get; private set; }
        public string PendingMimeType { get; private set; }
        public string PendingExtension { get; private set; }

        public bool ValidateAndStageLocalImage(string filePath, out string errorMessage)
        {
            errorMessage = string.Empty;

            if (string.IsNullOrEmpty(filePath) || !File.Exists(filePath))
            {
                errorMessage = "File gambar tidak ditemukan.";
                return false;
            }

            string ext = Path.GetExtension(filePath).ToLowerInvariant();
            string mime = ext switch
            {
                ".png" => "image/png",
                ".jpg" => "image/jpeg",
                ".jpeg" => "image/jpeg",
                ".webp" => "image/webp",
                _ => string.Empty
            };

            if (string.IsNullOrEmpty(mime))
            {
                errorMessage = "Format gambar harus PNG, JPG, atau WEBP.";
                return false;
            }

            byte[] bytes = File.ReadAllBytes(filePath);
            return ValidateAndStageImageBytes(bytes, mime, ext, out errorMessage);
        }

        public bool ValidateAndStageImageBytes(byte[] bytes, string mimeType, string extension, out string errorMessage)
        {
            errorMessage = string.Empty;

            if (bytes == null || bytes.Length == 0)
            {
                errorMessage = "File gambar kosong.";
                return false;
            }

            if (bytes.Length > StorageManager.MaxAvatarBytes)
            {
                errorMessage = "Ukuran gambar maksimal adalah 2 MB.";
                return false;
            }

            Texture2D preview = new Texture2D(2, 2, TextureFormat.RGBA32, false);
            if (!preview.LoadImage(bytes))
            {
                Destroy(preview);
                errorMessage = "File gambar tidak dapat dibaca atau rusak.";
                return false;
            }

            ClearPendingPreview();
            PendingPreviewTexture = preview;
            PendingUploadBytes = bytes;
            PendingMimeType = mimeType;
            PendingExtension = extension;
            return true;
        }

        public void ClearPendingPreview()
        {
            if (PendingPreviewTexture != null)
            {
                Destroy(PendingPreviewTexture);
                PendingPreviewTexture = null;
            }

            PendingUploadBytes = null;
            PendingMimeType = null;
            PendingExtension = null;
        }

        public async Task<(bool success, string message)> SavePendingAvatarAsync()
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return (false, "Anda harus login terlebih dahulu.");
            }

            if (!AuthManager.Instance.IsEmailVerified)
            {
                return (false, "Verifikasi email Anda sebelum mengganti Avatar.");
            }

            if (PendingUploadBytes == null)
            {
                return (false, "Pilih gambar avatar terlebih dahulu.");
            }

            try
            {
                string uid = AuthManager.Instance.CurrentUser.UserId;
                string url = await StorageManager.Instance.UploadAvatarAsync(
                    uid,
                    PendingUploadBytes,
                    PendingMimeType,
                    PendingExtension
                );

                await FirestoreManager.Instance.UpdateAvatarAsync(uid, url, "custom");
                await ProfileManager.Instance.LoadProfileAsync(uid);
                ClearPendingPreview();

                return (true, "Avatar berhasil disimpan ke Cloud Storage.");
            }
            catch (Exception ex)
            {
                return (false, $"Gagal mengunggah avatar: {ex.Message}");
            }
        }

        public async Task<(bool success, string message)> SelectPresetAvatarAsync(string presetId)
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return (false, "Anda harus login terlebih dahulu.");
            }

            if (!AuthManager.Instance.IsEmailVerified)
            {
                return (false, "Verifikasi email Anda sebelum mengganti Avatar.");
            }

            try
            {
                string uid = AuthManager.Instance.CurrentUser.UserId;
                await FirestoreManager.Instance.UpdateAvatarAsync(uid, string.Empty, presetId);
                await ProfileManager.Instance.LoadProfileAsync(uid);
                return (true, "Avatar preset berhasil diterapkan.");
            }
            catch (Exception ex)
            {
                return (false, $"Gagal menyimpan preset avatar: {ex.Message}");
            }
        }

        public IEnumerator LoadAvatarSpriteCoroutine(string avatarUrl, Sprite fallbackSprite, Action<Sprite> onLoaded)
        {
            if (string.IsNullOrEmpty(avatarUrl) || !avatarUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            using UnityWebRequest request = UnityWebRequestTexture.GetTexture(avatarUrl);
            request.timeout = 10;
            yield return request.SendWebRequest();

            if (request.result != UnityWebRequest.Result.Success)
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            Texture2D tex = DownloadHandlerTexture.GetContent(request);
            if (tex == null)
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            Sprite sprite = Sprite.Create(
                tex,
                new Rect(0, 0, tex.width, tex.height),
                new Vector2(0.5f, 0.5f)
            );
            onLoaded?.Invoke(sprite);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Profile/ProfileManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.ProfileManager,
    summary: 'Loads and caches latest PlayerData from Cloud Firestore and broadcasts profile updates to all UI subscribers.',
    content: `using System;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Database;
using Laplace.Game.Level;
using Laplace.Game.Utilities;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Coordinates fetching and broadcasting the player's latest profile from Cloud Firestore.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ProfileManager : PersistentSingleton<ProfileManager>
    {
        public event Action<PlayerData> OnProfileUpdated;

        public PlayerData CurrentProfile { get; private set; }

        public async Task<PlayerData> LoadProfileAsync(string uid)
        {
            if (string.IsNullOrEmpty(uid))
            {
                CurrentProfile = null;
                OnProfileUpdated?.Invoke(null);
                return null;
            }

            PlayerData fetched = await FirestoreManager.Instance.GetPlayerProfileAsync(uid);
            CurrentProfile = fetched;

            if (fetched != null)
            {
                AccountLevelManager.Instance.SyncFromProfile(fetched);
            }

            OnProfileUpdated?.Invoke(CurrentProfile);
            return CurrentProfile;
        }

        public async Task<PlayerData> RefreshCurrentProfileAsync()
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return null;
            }

            return await LoadProfileAsync(AuthManager.Instance.CurrentUser.UserId);
        }

        public void ClearCachedProfile()
        {
            CurrentProfile = null;
            OnProfileUpdated?.Invoke(null);
        }
    }
}
`,
  },

  // =========================================================================
  // LEVEL
  // =========================================================================
  {
    path: 'Assets/Scripts/Level/AccountEXPManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.AccountEXPManager,
    summary: 'Deterministic EXP curve calculator (Next Level EXP & progress ratio) matching backend validation rules; read-only on client.',
    content: `using UnityEngine;

namespace Laplace.Game.Level
{
    /// <summary>
    /// Pure read-only EXP curve helper mirroring the backend Cloud Function progression formula.
    /// Client code cannot mutate EXP or Level in Firestore (enforced by firestore.rules).
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountEXPManager : MonoBehaviour
    {
        public const int BaseExpRequirement = 100;

        public int CurrentExp { get; private set; }
        public int TotalExp { get; private set; }

        public void SetReadOnlyExp(int currentLevelExp, int totalExp)
        {
            CurrentExp = Mathf.Max(0, currentLevelExp);
            TotalExp = Mathf.Max(0, totalExp);
        }

        public static int GetRequiredExpForNextLevel(int currentLevel)
        {
            int safeLevel = Mathf.Max(1, currentLevel);
            return BaseExpRequirement * safeLevel * safeLevel;
        }

        public float GetNormalizedProgress(int currentLevel)
        {
            int required = GetRequiredExpForNextLevel(currentLevel);
            if (required <= 0)
            {
                return 0f;
            }

            return Mathf.Clamp01((float)CurrentExp / required);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Level/AccountLevelManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.AccountLevelManager,
    summary: 'Synchronizes read-only Account Level & EXP metrics from server PlayerData and exposes progress data for ProfileUI.',
    content: `using System;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Level
{
    /// <summary>
    /// Holds authoritative server-synced Account Level and EXP state.
    /// Level progression mutations are executed exclusively on the backend.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountLevelManager : PersistentSingleton<AccountLevelManager>
    {
        [SerializeField]
        private AccountEXPManager expManager;

        public event Action<int, int, int, float> OnLevelDataChanged;

        public int CurrentLevel { get; private set; } = 1;
        public int CurrentExp => expManager != null ? expManager.CurrentExp : 0;
        public int TotalExp => expManager != null ? expManager.TotalExp : 0;
        public int NextLevelExp => AccountEXPManager.GetRequiredExpForNextLevel(CurrentLevel);
        public float ProgressRatio => expManager != null ? expManager.GetNormalizedProgress(CurrentLevel) : 0f;

        protected override void Awake()
        {
            base.Awake();
            if (expManager == null)
            {
                expManager = GetComponent<AccountEXPManager>() ?? gameObject.AddComponent<AccountEXPManager>();
            }
        }

        public void SyncFromProfile(PlayerData profile)
        {
            if (profile == null)
            {
                return;
            }

            CurrentLevel = Mathf.Max(1, profile.AccountLevel);
            if (expManager == null)
            {
                expManager = GetComponent<AccountEXPManager>() ?? gameObject.AddComponent<AccountEXPManager>();
            }

            expManager.SetReadOnlyExp(profile.AccountExp, profile.TotalExp);
            OnLevelDataChanged?.Invoke(CurrentLevel, CurrentExp, NextLevelExp, ProgressRatio);
        }
    }
}
`,
  },

  // =========================================================================
  // UI
  // =========================================================================
  {
    path: 'Assets/Scripts/UI/AccountLoadingUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.AccountLoadingUI,
    summary: 'Overlay spinner and loading indicator for async Firebase auth, Firestore, and Storage requests.',
    content: `using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// Displays a non-blocking or modal loading indicator during online Firebase operations.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountLoadingUI : MonoBehaviour
    {
        [SerializeField]
        private GameObject overlayRoot;

        [SerializeField]
        private RectTransform spinnerIcon;

        [SerializeField]
        private Text statusLabel;

        [SerializeField]
        private float spinSpeed = 240f;

        private bool _isVisible;

        private void Update()
        {
            if (_isVisible && spinnerIcon != null)
            {
                spinnerIcon.Rotate(0f, 0f, -spinSpeed * Time.unscaledDeltaTime);
            }
        }

        public void Show(string message = "Memproses...")
        {
            _isVisible = true;
            if (statusLabel != null)
            {
                statusLabel.text = message;
            }

            if (overlayRoot != null)
            {
                overlayRoot.SetActive(true);
            }
        }

        public void Hide()
        {
            _isVisible = false;
            if (overlayRoot != null)
            {
                overlayRoot.SetActive(false);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/UI/LoginUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.LoginUI,
    summary: 'Controls Login Screen & Forgot Password Screen: show/hide password, remember session, validation, and Firebase feedback.',
    content: `using Laplace.Game.Account;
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
`,
  },
  {
    path: 'Assets/Scripts/UI/RegisterUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.RegisterUI,
    summary: 'Controls Register Screen with username/email/password validation and transitions to Email Verification Screen.',
    content: `using Laplace.Game.Account;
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
`,
  },
  {
    path: 'Assets/Scripts/UI/VerificationUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.VerificationUI,
    summary: 'Controls Email Verification Screen: displays Unverified/Verified status, Resend Verification, Check Verification, and Logout.',
    content: `using Laplace.Game.Account;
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
`,
  },
  {
    path: 'Assets/Scripts/UI/ProfileUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_PROFILE_LEVEL_UI_GUIDS.ProfileUI,
    summary: 'Controls Player Profile Screen: displays Avatar, Nickname, Player ID + Copy, Level & EXP bar, Email, Registration Date, Verification Status, Edit Nickname, Change Avatar, Refresh, and confirmed Logout.',
    content: `using Laplace.Game.Account;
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
`,
  },
];
