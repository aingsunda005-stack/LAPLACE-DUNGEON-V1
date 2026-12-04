using System;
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
