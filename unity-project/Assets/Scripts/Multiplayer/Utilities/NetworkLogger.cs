using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Multiplayer.Utilities
{
    public static class NetworkLogger
    {
        private static readonly List<string> RecentEntries = new List<string>(64);
        public static event Action<string> OnLogAppended;

        public static IReadOnlyList<string> Entries => RecentEntries;

        public static void LogInfo(string message)
        {
            Append("[NET-INFO]", message, false);
        }

        public static void LogWarning(string message)
        {
            Append("[NET-WARN]", message, false);
            Debug.LogWarning($"[LaplaceNet] {message}");
        }

        public static void LogError(string message)
        {
            Append("[NET-ERR]", message, true);
            Debug.LogError($"[LaplaceNet] {message}");
        }

        private static void Append(string prefix, string message, bool isError)
        {
            string entry = $"{DateTime.UtcNow:HH:mm:ss} {prefix} {message}";
            if (RecentEntries.Count >= 64) RecentEntries.RemoveAt(0);
            RecentEntries.Add(entry);
            if (!isError) Debug.Log($"[LaplaceNet] {entry}");
            OnLogAppended?.Invoke(entry);
        }
    }
}
