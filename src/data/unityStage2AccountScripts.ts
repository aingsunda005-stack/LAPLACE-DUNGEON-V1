import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE2_ACCOUNT_AND_DB_GUIDS = {
  FirebaseManager: 'd4000000000000000000000000000001',
  FirestoreManager: 'd4000000000000000000000000000002',
  StorageManager: 'd4000000000000000000000000000003',
  AuthManager: 'd4000000000000000000000000000004',
  SessionManager: 'd4000000000000000000000000000005',
  LoginManager: 'd4000000000000000000000000000006',
  RegisterManager: 'd4000000000000000000000000000007',
  LogoutManager: 'd4000000000000000000000000000008',
  AccountVerification: 'd4000000000000000000000000000009',
} as const;

export const UNITY_STAGE2_ACCOUNT_DB_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // DATABASE
  // =========================================================================
  {
    path: 'Assets/Scripts/Database/FirebaseManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.FirebaseManager,
    summary: 'Initializes FirebaseApp, Auth, Firestore, and Storage; verifies google-services.json configuration and exposes readiness state.',
    content: `using System;
using System.Threading.Tasks;
using Firebase;
using Firebase.Auth;
using Firebase.Firestore;
using Firebase.Storage;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Central initializer for Firebase Authentication, Cloud Firestore, and Firebase Storage.
    /// Validates dependencies and configuration without falling back to fake auth.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FirebaseManager : PersistentSingleton<FirebaseManager>
    {
        public event Action OnFirebaseInitialized;
        public event Action<string> OnFirebaseConfigurationError;

        public bool IsInitialized { get; private set; }
        public bool IsInitializing { get; private set; }
        public string LastErrorMessage { get; private set; }

        public FirebaseApp App { get; private set; }
        public FirebaseAuth Auth { get; private set; }
        public FirebaseFirestore Firestore { get; private set; }
        public FirebaseStorage Storage { get; private set; }

        private Task<bool> _initializationTask;

        public Task<bool> EnsureInitializedAsync()
        {
            if (IsInitialized)
            {
                return Task.FromResult(true);
            }

            if (_initializationTask != null && !_initializationTask.IsCompleted)
            {
                return _initializationTask;
            }

            _initializationTask = InitializeInternalAsync();
            return _initializationTask;
        }

        private async Task<bool> InitializeInternalAsync()
        {
            IsInitializing = true;
            LastErrorMessage = string.Empty;

            try
            {
                DependencyStatus dependencyStatus = await FirebaseApp.CheckAndFixDependenciesAsync();
                if (dependencyStatus != DependencyStatus.Available)
                {
                    LastErrorMessage =
                        $"Firebase dependencies tidak tersedia ({dependencyStatus}). Pastikan Google Play Services dan Firebase SDK sudah terpasang (lihat FirebaseSetup.md).";
                    Debug.LogError($"[FirebaseManager] {LastErrorMessage}");
                    OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                    return false;
                }

                App = FirebaseApp.DefaultInstance;
                if (App == null || string.IsNullOrEmpty(App.Options?.ProjectId) || App.Options.ProjectId.Contains("YOUR_PROJECT"))
                {
                    LastErrorMessage =
                        "Konfigurasi Firebase belum lengkap. Tambahkan Assets/google-services.json dari Firebase Console (lihat FirebaseSetup.md).";
                    Debug.LogError($"[FirebaseManager] {LastErrorMessage}");
                    OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                    return false;
                }

                Auth = FirebaseAuth.DefaultInstance;
                Firestore = FirebaseFirestore.DefaultInstance;
                Storage = FirebaseStorage.DefaultInstance;

                IsInitialized = true;
                OnFirebaseInitialized?.Invoke();
                return true;
            }
            catch (Exception ex)
            {
                LastErrorMessage = $"Gagal menginisialisasi Firebase: {ex.Message}";
                Debug.LogException(ex);
                OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                return false;
            }
            finally
            {
                IsInitializing = false;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Database/FirestoreManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.FirestoreManager,
    summary: 'Cloud Firestore data access layer: atomic registration batch (users, playerIds, usernames, nicknames), profile fetch, and verified updates.',
    content: `using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Firebase.Firestore;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Handles all Cloud Firestore read/write operations for player accounts,
    /// uniqueness claims (usernames, nicknames, playerIds), and profile synchronization.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FirestoreManager : PersistentSingleton<FirestoreManager>
    {
        private const string UsersCollection = "users";
        private const string UsernamesCollection = "usernames";
        private const string NicknamesCollection = "nicknames";
        private const string PlayerIdsCollection = "playerIds";

        private FirebaseFirestore Db => FirebaseManager.Instance.Firestore;

        public async Task<bool> IsUsernameAvailableAsync(string username)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string key = username.Trim().ToLowerInvariant();
            DocumentSnapshot snap = await Db.Collection(UsernamesCollection).Document(key).GetSnapshotAsync();
            return !snap.Exists;
        }

        public async Task<bool> IsNicknameAvailableAsync(string nickname)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string key = nickname.Trim().ToLowerInvariant();
            DocumentSnapshot snap = await Db.Collection(NicknamesCollection).Document(key).GetSnapshotAsync();
            return !snap.Exists;
        }

        public async Task<bool> IsPlayerIdAvailableAsync(string playerId)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentSnapshot snap = await Db.Collection(PlayerIdsCollection).Document(playerId).GetSnapshotAsync();
            return !snap.Exists;
        }

        /// <summary>
        /// Atomically writes users/{uid}, playerIds/{playerId}, usernames/{usernameLower},
        /// and nicknames/{nicknameLower} so uniqueness is enforced by Firestore Security Rules.
        /// </summary>
        public async Task CreatePlayerAccountAtomicAsync(PlayerData data)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            WriteBatch batch = Db.StartBatch();

            DocumentReference userRef = Db.Collection(UsersCollection).Document(data.Uid);
            DocumentReference playerIdRef = Db.Collection(PlayerIdsCollection).Document(data.PlayerId);
            DocumentReference usernameRef = Db.Collection(UsernamesCollection).Document(data.Username.ToLowerInvariant());
            DocumentReference nicknameRef = Db.Collection(NicknamesCollection).Document(data.Nickname.ToLowerInvariant());

            batch.Set(playerIdRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "playerId", data.PlayerId },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(usernameRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "username", data.Username },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(nicknameRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "nickname", data.Nickname },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(userRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "playerId", data.PlayerId },
                { "username", data.Username },
                { "nickname", data.Nickname },
                { "email", data.Email },
                { "avatarUrl", data.AvatarUrl ?? string.Empty },
                { "avatarPresetId", string.IsNullOrEmpty(data.AvatarPresetId) ? "preset_sentinel" : data.AvatarPresetId },
                { "accountLevel", 1 },
                { "accountExp", 0 },
                { "totalExp", 0 },
                { "emailVerified", false },
                { "registrationDate", FieldValue.ServerTimestamp },
                { "updatedAt", FieldValue.ServerTimestamp }
            });

            await batch.CommitAsync();
        }

        public async Task<PlayerData> GetPlayerProfileAsync(string uid)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentReference docRef = Db.Collection(UsersCollection).Document(uid);
            DocumentSnapshot snapshot = await docRef.GetSnapshotAsync(Source.Server);
            if (!snapshot.Exists)
            {
                return null;
            }

            return PlayerData.FromFirestore(snapshot);
        }

        public async Task SyncEmailVerifiedAsync(string uid)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentReference userRef = Db.Collection(UsersCollection).Document(uid);
            await userRef.UpdateAsync(new Dictionary<string, object>
            {
                { "emailVerified", true },
                { "updatedAt", FieldValue.ServerTimestamp }
            });
        }

        public async Task UpdateNicknameAtomicAsync(string uid, string previousNickname, string nextNickname)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string prevKey = (previousNickname ?? string.Empty).Trim().ToLowerInvariant();
            string nextKey = nextNickname.Trim().ToLowerInvariant();

            WriteBatch batch = Db.StartBatch();

            if (!string.IsNullOrEmpty(prevKey) && prevKey != nextKey)
            {
                batch.Delete(Db.Collection(NicknamesCollection).Document(prevKey));
            }

            if (prevKey != nextKey)
            {
                batch.Set(Db.Collection(NicknamesCollection).Document(nextKey), new Dictionary<string, object>
                {
                    { "uid", uid },
                    { "nickname", nextNickname.Trim() },
                    { "createdAt", FieldValue.ServerTimestamp }
                });
            }

            batch.Update(Db.Collection(UsersCollection).Document(uid), new Dictionary<string, object>
            {
                { "nickname", nextNickname.Trim() },
                { "updatedAt", FieldValue.ServerTimestamp }
            });

            await batch.CommitAsync();
        }

        public async Task UpdateAvatarAsync(string uid, string avatarUrl, string avatarPresetId)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            await Db.Collection(UsersCollection).Document(uid).UpdateAsync(new Dictionary<string, object>
            {
                { "avatarUrl", avatarUrl ?? string.Empty },
                { "avatarPresetId", avatarPresetId ?? "custom" },
                { "updatedAt", FieldValue.ServerTimestamp }
            });
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Database/StorageManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.StorageManager,
    summary: 'Firebase Storage uploader for player avatars over HTTPS with content-type metadata and 2MB size guard.',
    content: `using System;
using System.Threading.Tasks;
using Firebase.Storage;
using Laplace.Game.Utilities;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Uploads validated avatar image bytes to Firebase Storage under avatars/{uid}/
    /// and returns the HTTPS download URL.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class StorageManager : PersistentSingleton<StorageManager>
    {
        public const int MaxAvatarBytes = 2 * 1024 * 1024; // 2 MB

        public async Task<string> UploadAvatarAsync(string uid, byte[] imageBytes, string mimeType, string extension)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            if (string.IsNullOrEmpty(uid))
            {
                throw new ArgumentException("UID tidak valid untuk upload avatar.");
            }

            if (imageBytes == null || imageBytes.Length == 0)
            {
                throw new ArgumentException("File gambar kosong.");
            }

            if (imageBytes.Length > MaxAvatarBytes)
            {
                throw new ArgumentException("Ukuran avatar melebihi batas maksimal 2 MB.");
            }

            string cleanExt = extension.TrimStart('.').ToLowerInvariant();
            if (cleanExt != "png" && cleanExt != "jpg" && cleanExt != "jpeg" && cleanExt != "webp")
            {
                throw new ArgumentException("Format avatar harus PNG, JPG, atau WEBP.");
            }

            string fileName = $"avatar_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}.{cleanExt}";
            StorageReference avatarRef = FirebaseManager.Instance.Storage
                .GetReference($"avatars/{uid}/{fileName}");

            var metadata = new MetadataChange
            {
                ContentType = mimeType
            };

            await avatarRef.PutBytesAsync(imageBytes, metadata);
            Uri downloadUri = await avatarRef.GetDownloadUrlAsync();
            return downloadUri.ToString();
        }
    }
}
`,
  },

  // =========================================================================
  // ACCOUNT
  // =========================================================================
  {
    path: 'Assets/Scripts/Account/SessionManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.SessionManager,
    summary: 'Manages Remember Session preference without storing passwords or access tokens in PlayerPrefs; enforces sign-out on non-remembered cold launches.',
    content: `using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Coordinates Firebase Auth session persistence without ever saving
    /// raw passwords or access tokens in PlayerPrefs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SessionManager : PersistentSingleton<SessionManager>
    {
        private const string RememberSessionKey = "Laplace_RememberSession";
        private bool _coldStartChecked;

        public bool RememberSession
        {
            get => PlayerPrefs.GetInt(RememberSessionKey, 1) == 1;
            set
            {
                PlayerPrefs.SetInt(RememberSessionKey, value ? 1 : 0);
                PlayerPrefs.Save();
            }
        }

        public FirebaseUser CurrentUser =>
            FirebaseManager.Instance.IsInitialized
                ? FirebaseManager.Instance.Auth.CurrentUser
                : null;

        public bool HasActiveSession => CurrentUser != null;

        /// <summary>
        /// Enforces Remember Session policy on initial launch.
        /// If the user opted out of Remember Session, clears any cached Firebase session.
        /// </summary>
        public void ApplyColdStartSessionPolicy()
        {
            if (_coldStartChecked || !FirebaseManager.Instance.IsInitialized)
            {
                return;
            }

            _coldStartChecked = true;

            if (!RememberSession && FirebaseManager.Instance.Auth.CurrentUser != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }
        }

        public void ClearLocalSession()
        {
            RememberSession = false;
            if (FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Auth.CurrentUser != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Account/AuthManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.AuthManager,
    summary: 'Central authentication coordinator listening to FirebaseAuth.StateChanged and routing users between Login, Verification, and Profile.',
    content: `using System;
using System.Threading.Tasks;
using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    public enum AuthDestination
    {
        ConfigurationRequired,
        Login,
        EmailVerification,
        Profile
    }

    /// <summary>
    /// Orchestrates Firebase Auth initialization, session restoration,
    /// verification gating, and state notifications across Account UI screens.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AuthManager : PersistentSingleton<AuthManager>
    {
        public event Action<AuthDestination, string> OnAuthStateResolved;
        public event Action<string> OnAuthError;

        public FirebaseUser CurrentUser => SessionManager.Instance.CurrentUser;
        public bool IsSignedIn => CurrentUser != null;
        public bool IsEmailVerified => CurrentUser != null && CurrentUser.IsEmailVerified;

        private bool _subscribed;

        public async Task<AuthDestination> InitializeAndResolveAsync()
        {
            bool ok = await FirebaseManager.Instance.EnsureInitializedAsync();
            if (!ok)
            {
                string msg = FirebaseManager.Instance.LastErrorMessage;
                OnAuthStateResolved?.Invoke(AuthDestination.ConfigurationRequired, msg);
                return AuthDestination.ConfigurationRequired;
            }

            SubscribeAuthEvents();
            SessionManager.Instance.ApplyColdStartSessionPolicy();
            return await EvaluateCurrentUserAsync();
        }

        public async Task<AuthDestination> EvaluateCurrentUserAsync()
        {
            FirebaseUser user = CurrentUser;
            if (user == null)
            {
                ProfileManager.Instance.ClearCachedProfile();
                OnAuthStateResolved?.Invoke(AuthDestination.Login, "Silakan masuk ke akun Anda.");
                return AuthDestination.Login;
            }

            try
            {
                await user.ReloadAsync();
            }
            catch (Exception ex)
            {
                OnAuthError?.Invoke($"Gagal menyegarkan sesi: {ex.Message}");
            }

            await ProfileManager.Instance.LoadProfileAsync(user.UserId);

            if (!user.IsEmailVerified)
            {
                OnAuthStateResolved?.Invoke(AuthDestination.EmailVerification, "Email belum diverifikasi.");
                return AuthDestination.EmailVerification;
            }

            if (ProfileManager.Instance.CurrentProfile != null && !ProfileManager.Instance.CurrentProfile.EmailVerified)
            {
                await FirestoreManager.Instance.SyncEmailVerifiedAsync(user.UserId);
                await ProfileManager.Instance.LoadProfileAsync(user.UserId);
            }

            OnAuthStateResolved?.Invoke(AuthDestination.Profile, "Sesi aktif.");
            return AuthDestination.Profile;
        }

        private void SubscribeAuthEvents()
        {
            if (_subscribed || FirebaseManager.Instance.Auth == null)
            {
                return;
            }

            FirebaseManager.Instance.Auth.StateChanged += HandleFirebaseAuthStateChanged;
            _subscribed = true;
        }

        private void HandleFirebaseAuthStateChanged(object sender, EventArgs args)
        {
            if (FirebaseManager.Instance.Auth.CurrentUser == null)
            {
                ProfileManager.Instance.ClearCachedProfile();
            }
        }

        private void OnDestroy()
        {
            if (_subscribed && FirebaseManager.HasInstance && FirebaseManager.Instance.Auth != null)
            {
                FirebaseManager.Instance.Auth.StateChanged -= HandleFirebaseAuthStateChanged;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Account/LoginManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.LoginManager,
    summary: 'Handles Email/Username login validation, HTTPS Firebase Auth sign-in, password reset emails, and clear Firebase error mapping.',
    content: `using System;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Firebase;
using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    public readonly struct AuthResult
    {
        public readonly bool Success;
        public readonly string Message;
        public readonly AuthDestination NextScreen;

        public AuthResult(bool success, string message, AuthDestination nextScreen)
        {
            Success = success;
            Message = message;
            NextScreen = nextScreen;
        }
    }

    /// <summary>
    /// Validates login credentials, handles Remember Session, executes online Firebase Auth login,
    /// and sends password reset emails over HTTPS.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LoginManager : PersistentSingleton<LoginManager>
    {
        private static readonly Regex EmailRegex =
            new Regex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

        public async Task<AuthResult> LoginAsync(string emailOrUsername, string password, bool rememberSession)
        {
            string identifier = (emailOrUsername ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(identifier))
            {
                return new AuthResult(false, "Email atau Username wajib diisi.", AuthDestination.Login);
            }

            if (string.IsNullOrEmpty(password) || password.Length < 6)
            {
                return new AuthResult(false, "Password minimal 6 karakter.", AuthDestination.Login);
            }

            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                return new AuthResult(false, FirebaseManager.Instance.LastErrorMessage, AuthDestination.ConfigurationRequired);
            }

            if (!identifier.Contains("@"))
            {
                return new AuthResult(
                    false,
                    "Login menggunakan Username memerlukan endpoint Cloud Function resolveUsernameForLogin atau gunakan Email akun Anda untuk autentikasi Firebase Auth langsung.",
                    AuthDestination.Login
                );
            }

            if (!EmailRegex.IsMatch(identifier))
            {
                return new AuthResult(false, "Format email tidak valid.", AuthDestination.Login);
            }

            try
            {
                SessionManager.Instance.RememberSession = rememberSession;
                AuthResult<FirebaseUser> signInResult = null;
                Firebase.Auth.AuthResult authResult =
                    await FirebaseManager.Instance.Auth.SignInWithEmailAndPasswordAsync(identifier, password);

                if (authResult == null || authResult.User == null)
                {
                    return new AuthResult(false, "Autentikasi gagal. Periksa kembali kredensial Anda.", AuthDestination.Login);
                }

                AuthDestination next = await AuthManager.Instance.EvaluateCurrentUserAsync();
                string message = next == AuthDestination.EmailVerification
                    ? "Login berhasil. Silakan verifikasi email Anda untuk mengakses seluruh fitur profil."
                    : "Login berhasil!";
                return new AuthResult(true, message, next);
            }
            catch (FirebaseException fbEx)
            {
                return new AuthResult(false, MapFirebaseLoginError((AuthError)fbEx.ErrorCode, fbEx.Message), AuthDestination.Login);
            }
            catch (Exception ex)
            {
                return new AuthResult(false, $"Login gagal: {ex.Message}", AuthDestination.Login);
            }
        }

        public async Task<AuthResult> SendPasswordResetAsync(string email)
        {
            string trimmed = (email ?? string.Empty).Trim();
            if (!EmailRegex.IsMatch(trimmed))
            {
                return new AuthResult(false, "Masukkan alamat email yang valid.", AuthDestination.Login);
            }

            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                return new AuthResult(false, FirebaseManager.Instance.LastErrorMessage, AuthDestination.ConfigurationRequired);
            }

            try
            {
                await FirebaseManager.Instance.Auth.SendPasswordResetEmailAsync(trimmed);
                return new AuthResult(true, $"Tautan reset password telah dikirim ke {trimmed}.", AuthDestination.Login);
            }
            catch (FirebaseException fbEx)
            {
                return new AuthResult(false, MapFirebaseLoginError((AuthError)fbEx.ErrorCode, fbEx.Message), AuthDestination.Login);
            }
            catch (Exception ex)
            {
                return new AuthResult(false, $"Gagal mengirim email reset password: {ex.Message}", AuthDestination.Login);
            }
        }

        private static string MapFirebaseLoginError(AuthError errorCode, string fallback)
        {
            return errorCode switch
            {
                AuthError.InvalidEmail => "Format email tidak valid.",
                AuthError.WrongPassword => "Password salah.",
                AuthError.UserNotFound => "Akun dengan email tersebut tidak ditemukan.",
                AuthError.UserDisabled => "Akun ini telah dinonaktifkan.",
                AuthError.TooManyRequests => "Terlalu banyak percobaan gagal. Coba beberapa saat lagi.",
                AuthError.OperationNotAllowed => "Email/Password Sign-in belum diaktifkan di Firebase Console.",
                AuthError.NetworkRequestFailed => "Koneksi internet bermasalah. Periksa jaringan Anda.",
                _ => string.IsNullOrEmpty(fallback) ? "Terjadi kesalahan autentikasi." : fallback
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Account/RegisterManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.RegisterManager,
    summary: 'Validates username, email, password strength & confirmation, reserves unique Player ID, creates Firebase Auth user + Firestore profile, and sends verification email.',
    content: `using System;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Firebase;
using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Handles online account registration:
    /// validates inputs, checks username uniqueness, creates Firebase Auth user,
    /// generates unique Player ID, writes Firestore profile atomically, and dispatches verification email.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RegisterManager : PersistentSingleton<RegisterManager>
    {
        private static readonly Regex UsernameRegex =
            new Regex(@"^[a-zA-Z0-9_\.]{3,20}$", RegexOptions.Compiled);

        private static readonly Regex EmailRegex =
            new Regex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

        public static string ValidateRegistrationInput(
            string username,
            string email,
            string password,
            string confirmPassword)
        {
            string u = (username ?? string.Empty).Trim();
            string e = (email ?? string.Empty).Trim();

            if (!UsernameRegex.IsMatch(u))
            {
                return "Username harus 3–20 karakter dan hanya boleh huruf, angka, titik, atau underscore.";
            }

            if (!EmailRegex.IsMatch(e))
            {
                return "Format email tidak valid.";
            }

            if (!IsStrongPassword(password))
            {
                return "Password harus minimal 8 karakter dan mengandung huruf besar, huruf kecil, serta angka.";
            }

            if (password != confirmPassword)
            {
                return "Konfirmasi password tidak cocok.";
            }

            return string.Empty;
        }

        public static bool IsStrongPassword(string password)
        {
            if (string.IsNullOrEmpty(password) || password.Length < 8)
            {
                return false;
            }

            bool hasUpper = false;
            bool hasLower = false;
            bool hasDigit = false;

            foreach (char c in password)
            {
                if (char.IsUpper(c)) hasUpper = true;
                else if (char.IsLower(c)) hasLower = true;
                else if (char.IsDigit(c)) hasDigit = true;
            }

            return hasUpper && hasLower && hasDigit;
        }

        public async Task<AuthResult> RegisterAsync(
            string username,
            string email,
            string password,
            string confirmPassword)
        {
            string validationError = ValidateRegistrationInput(username, email, password, confirmPassword);
            if (!string.IsNullOrEmpty(validationError))
            {
                return new AuthResult(false, validationError, AuthDestination.Login);
            }

            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                return new AuthResult(false, FirebaseManager.Instance.LastErrorMessage, AuthDestination.ConfigurationRequired);
            }

            string cleanUsername = username.Trim();
            string cleanEmail = email.Trim();

            try
            {
                bool usernameAvailable = await FirestoreManager.Instance.IsUsernameAvailableAsync(cleanUsername);
                if (!usernameAvailable)
                {
                    return new AuthResult(false, "Username sudah digunakan. Pilih username lain.", AuthDestination.Login);
                }

                Firebase.Auth.AuthResult created =
                    await FirebaseManager.Instance.Auth.CreateUserWithEmailAndPasswordAsync(cleanEmail, password);

                if (created == null || created.User == null)
                {
                    return new AuthResult(false, "Gagal membuat akun di Firebase Authentication.", AuthDestination.Login);
                }

                FirebaseUser user = created.User;
                string uniquePlayerId = await PlayerIDManager.Instance.GenerateUniquePlayerIdAsync();

                var profileData = new PlayerData
                {
                    Uid = user.UserId,
                    PlayerId = uniquePlayerId,
                    Username = cleanUsername,
                    Nickname = cleanUsername,
                    Email = cleanEmail,
                    AvatarUrl = string.Empty,
                    AvatarPresetId = "preset_sentinel",
                    AccountLevel = 1,
                    AccountExp = 0,
                    TotalExp = 0,
                    EmailVerified = false
                };

                await FirestoreManager.Instance.CreatePlayerAccountAtomicAsync(profileData);
                await user.SendEmailVerificationAsync();
                await ProfileManager.Instance.LoadProfileAsync(user.UserId);

                return new AuthResult(
                    true,
                    "Registrasi berhasil! Email verifikasi telah dikirim ke inbox Anda.",
                    AuthDestination.EmailVerification
                );
            }
            catch (FirebaseException fbEx)
            {
                return new AuthResult(false, MapFirebaseRegisterError((AuthError)fbEx.ErrorCode, fbEx.Message), AuthDestination.Login);
            }
            catch (Exception ex)
            {
                return new AuthResult(false, $"Registrasi gagal: {ex.Message}", AuthDestination.Login);
            }
        }

        private static string MapFirebaseRegisterError(AuthError errorCode, string fallback)
        {
            return errorCode switch
            {
                AuthError.EmailAlreadyInUse => "Email sudah terdaftar. Gunakan email lain atau lakukan Login.",
                AuthError.InvalidEmail => "Format email tidak valid.",
                AuthError.WeakPassword => "Password terlalu lemah.",
                AuthError.OperationNotAllowed => "Email/Password Sign-in belum diaktifkan di Firebase Console.",
                AuthError.NetworkRequestFailed => "Koneksi internet gagal saat registrasi.",
                _ => string.IsNullOrEmpty(fallback) ? "Registrasi gagal." : fallback
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Account/LogoutManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.LogoutManager,
    summary: 'Executes confirmed logout, clears Firebase Auth session and local state, and guarantees user is returned to Login.',
    content: `using System;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Handles clean user logout: clears Firebase session, clears cached profile data,
    /// resets Remember Session flag, and notifies UI to return to Login Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LogoutManager : PersistentSingleton<LogoutManager>
    {
        public event Action OnLoggedOut;

        public void Logout()
        {
            if (FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Auth != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }

            SessionManager.Instance.ClearLocalSession();
            ProfileManager.Instance.ClearCachedProfile();
            OnLoggedOut?.Invoke();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Account/AccountVerification.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE2_ACCOUNT_AND_DB_GUIDS.AccountVerification,
    summary: 'Resends Firebase verification email, reloads official FirebaseUser.IsEmailVerified status, and syncs Firestore only when verified.',
    content: `using System;
using System.Threading.Tasks;
using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Manages official Firebase Authentication email verification checks and resend requests.
    /// Never trusts client-side verification flags without FirebaseUser.ReloadAsync().
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountVerification : PersistentSingleton<AccountVerification>
    {
        public async Task<AuthResult> ResendVerificationEmailAsync()
        {
            FirebaseUser user = AuthManager.Instance.CurrentUser;
            if (user == null)
            {
                return new AuthResult(false, "Tidak ada sesi akun aktif.", AuthDestination.Login);
            }

            try
            {
                await user.SendEmailVerificationAsync();
                return new AuthResult(true, $"Email verifikasi dikirim ulang ke {user.Email}.", AuthDestination.EmailVerification);
            }
            catch (Exception ex)
            {
                return new AuthResult(false, $"Gagal mengirim ulang email verifikasi: {ex.Message}", AuthDestination.EmailVerification);
            }
        }

        public async Task<AuthResult> RefreshAndCheckVerificationAsync()
        {
            FirebaseUser user = AuthManager.Instance.CurrentUser;
            if (user == null)
            {
                return new AuthResult(false, "Sesi tidak ditemukan. Silakan login kembali.", AuthDestination.Login);
            }

            try
            {
                await user.ReloadAsync();
                if (!user.IsEmailVerified)
                {
                    return new AuthResult(
                        false,
                        "Status masih Unverified. Klik tautan verifikasi di email Anda lalu cek kembali.",
                        AuthDestination.EmailVerification
                    );
                }

                await FirestoreManager.Instance.SyncEmailVerifiedAsync(user.UserId);
                await ProfileManager.Instance.LoadProfileAsync(user.UserId);

                return new AuthResult(
                    true,
                    "Verifikasi email berhasil! Akun Anda kini berstatus Verified.",
                    AuthDestination.Profile
                );
            }
            catch (Exception ex)
            {
                return new AuthResult(false, $"Gagal memeriksa status verifikasi: {ex.Message}", AuthDestination.EmailVerification);
            }
        }
    }
}
`,
  },
];
