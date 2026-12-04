using System;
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
