using System;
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
            new Regex(@"^[a-zA-Z0-9_- ]{3,20}$", RegexOptions.Compiled);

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
