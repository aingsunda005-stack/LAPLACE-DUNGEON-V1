using System;
using UnityEngine;

namespace Laplace.Game.Loading
{
    /// <summary>
    /// Tracks normalized asynchronous loading progress (0.0 - 1.0),
    /// percentage (0 - 100%), and localized loading stage messages.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LoadingProgress : MonoBehaviour
    {
        public event Action<float, int, string> OnProgressChanged;

        public float NormalizedProgress { get; private set; }
        public int Percentage { get; private set; }
        public string StatusMessage { get; private set; } = "Memulai...";

        public void ResetProgress()
        {
            NormalizedProgress = 0f;
            Percentage = 0;
            StatusMessage = "Memulai pemuatan...";
            OnProgressChanged?.Invoke(NormalizedProgress, Percentage, StatusMessage);
        }

        public void SetProgress(float normalizedValue)
        {
            NormalizedProgress = Mathf.Clamp01(normalizedValue);
            Percentage = Mathf.RoundToInt(NormalizedProgress * 100f);
            StatusMessage = ResolveStatusMessage(NormalizedProgress);
            OnProgressChanged?.Invoke(NormalizedProgress, Percentage, StatusMessage);
        }

        private static string ResolveStatusMessage(float progress)
        {
            if (progress < 0.25f)
            {
                return "Menginisialisasi sistem grafis Android...";
            }

            if (progress < 0.65f)
            {
                return "Memuat aset scene secara asinkron...";
            }

            if (progress < 0.95f)
            {
                return "Menyiapkan antarmuka responsif...";
            }

            return "Selesai! Membuka scene tujuan...";
        }
    }
}
