using System;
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
            new Regex(@"^[^@s]+@[^@s]+.[^@s]+$", RegexOptions.Compiled);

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
