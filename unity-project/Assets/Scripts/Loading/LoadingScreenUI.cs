using System.Collections;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Loading
{
    /// <summary>
    /// Controls the responsive Loading Screen UI elements including
    /// background, logo placeholder, progress bar, 0-100% percentage text,
    /// loading status text, rotating spinner animation, and fade transitions.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LoadingScreenUI : MonoBehaviour
    {
        [Header("Fade Transition")]
        [SerializeField]
        private CanvasGroup rootCanvasGroup;

        [SerializeField, Range(0.1f, 1.5f)]
        private float fadeDuration = 0.35f;

        [Header("UI Elements")]
        [SerializeField]
        private Image backgroundImage;

        [SerializeField]
        private Image logoPlaceholderImage;

        [SerializeField]
        private Slider progressBar;

        [SerializeField]
        private Text percentageText;

        [SerializeField]
        private Text loadingStatusText;

        [SerializeField]
        private RectTransform loadingSpinner;

        [Header("Animation")]
        [SerializeField]
        private float spinnerDegreesPerSecond = 220f;

        [SerializeField]
        private LoadingProgress loadingProgress;

        private void Awake()
        {
            if (loadingProgress == null)
            {
#if UNITY_2022_2_OR_NEWER
                loadingProgress = FindFirstObjectByType<LoadingProgress>();
#else
                loadingProgress = FindObjectOfType<LoadingProgress>();
#endif
            }

            if (rootCanvasGroup != null)
            {
                rootCanvasGroup.alpha = 0f;
            }
        }

        private void OnEnable()
        {
            if (loadingProgress != null)
            {
                loadingProgress.OnProgressChanged += HandleProgressChanged;
            }
        }

        private void OnDisable()
        {
            if (loadingProgress != null)
            {
                loadingProgress.OnProgressChanged -= HandleProgressChanged;
            }
        }

        private void Update()
        {
            if (loadingSpinner != null)
            {
                loadingSpinner.Rotate(0f, 0f, -spinnerDegreesPerSecond * Time.unscaledDeltaTime);
            }
        }

        public void SetProgressImmediate(float normalizedProgress, string status)
        {
            UpdateDisplay(normalizedProgress, status);
        }

        public void UpdateDisplay(float normalizedProgress, string status)
        {
            float clamped = Mathf.Clamp01(normalizedProgress);
            int percent = Mathf.RoundToInt(clamped * 100f);

            if (progressBar != null)
            {
                progressBar.value = clamped;
            }

            if (percentageText != null)
            {
                percentageText.text = $"{percent}%";
            }

            if (loadingStatusText != null && !string.IsNullOrEmpty(status))
            {
                loadingStatusText.text = status;
            }
        }

        public IEnumerator FadeInAsync()
        {
            yield return FadeCanvasGroup(0f, 1f);
        }

        public IEnumerator FadeOutAsync()
        {
            yield return FadeCanvasGroup(1f, 0f);
        }

        private IEnumerator FadeCanvasGroup(float fromAlpha, float toAlpha)
        {
            if (rootCanvasGroup == null)
            {
                yield break;
            }

            if (fadeDuration <= 0.01f)
            {
                rootCanvasGroup.alpha = toAlpha;
                yield break;
            }

            float elapsed = 0f;
            rootCanvasGroup.alpha = fromAlpha;

            while (elapsed < fadeDuration)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / fadeDuration);
                rootCanvasGroup.alpha = Mathf.SmoothStep(fromAlpha, toAlpha, t);
                yield return null;
            }

            rootCanvasGroup.alpha = toAlpha;
        }

        private void HandleProgressChanged(float normalized, int percentage, string status)
        {
            if (progressBar != null)
            {
                progressBar.value = normalized;
            }

            if (percentageText != null)
            {
                percentageText.text = $"{percentage}%";
            }

            if (loadingStatusText != null)
            {
                loadingStatusText.text = status;
            }
        }
    }
}
