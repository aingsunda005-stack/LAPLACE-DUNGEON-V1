using System;
using System.Text.RegularExpressions;

namespace Laplace.Game.Multiplayer.Authentication
{
    public static class SessionValidator
    {
        private static readonly Regex PlayerIdRegex = new Regex("^[0-9]{10}$", RegexOptions.Compiled);

        public static bool IsLocalSessionValid(string playerId, string nickname, string ugsPlayerId)
        {
            if (string.IsNullOrWhiteSpace(playerId) || !PlayerIdRegex.IsMatch(playerId))
                return false;
            if (string.IsNullOrWhiteSpace(nickname) || nickname.Trim().Length < 3)
                return false;
            return !string.IsNullOrWhiteSpace(ugsPlayerId);
        }

        public static string BuildConnectionPayload(string playerId, string nickname, string characterId, int level)
        {
            return $"{playerId}|{nickname}|{characterId}|{Math.Max(1, level)}";
        }

        public static bool ValidateServerConnectionPayload(string payload, out string failureReason)
        {
            if (string.IsNullOrWhiteSpace(payload))
            {
                failureReason = "Empty authentication payload.";
                return false;
            }

            string[] parts = payload.Split('|');
            if (parts.Length < 4 || !PlayerIdRegex.IsMatch(parts[0]))
            {
                failureReason = "Invalid Player ID format in handshake.";
                return false;
            }

            if (string.IsNullOrWhiteSpace(parts[1]) || parts[1].Length > 24)
            {
                failureReason = "Invalid nickname in handshake.";
                return false;
            }

            failureReason = string.Empty;
            return true;
        }
    }
}
