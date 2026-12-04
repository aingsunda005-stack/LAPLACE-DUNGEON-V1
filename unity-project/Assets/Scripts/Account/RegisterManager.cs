using System;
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
            new Regex(@"^[a-zA-Z0-9_.]{3,20}$", RegexOptions.Compiled);

        private static readonly Regex EmailRegex =
            new Regex(@"^[^@s]+@[^@s]+.[^@s]+$", RegexOptions.Compiled);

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
