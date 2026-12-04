using System.Collections;
using Laplace.Game.Loading;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Laplace.Game.SceneManagement
{
    /// <summary>
    /// Executes asynchronous loading of the queued target scene inside LoadingScene.
    /// Coordinates progress updates and fade transitions with LoadingScreenUI.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SceneLoader : MonoBehaviour
    {
        [Header("Scene Loader References")]
        [SerializeField]
        private LoadingScreenUI loadingScreenUI;

        [SerializeField]
        private LoadingProgress loadingProgress;

        [Header("Loading Timing")]
        [SerializeField, Range(0.25f, 3f)]
        private float minimumLoadingDuration = 0.9f;

        [SerializeField, Range(0.5f, 5f)]
        private float progressFillSpeed = 1.6f;

        private bool _isLoading;

        private void Awake()
        {
            ResolveDependencies();
        }

        private IEnumerator Start()
        {
            if (_isLoading)
            {
                yield break;
            }

            _isLoading = true;
            string targetScene = ResolveTargetSceneName();

            if (loadingProgress != null)
            {
                loadingProgress.ResetProgress();
            }

            if (loadingScreenUI != null)
            {
                loadingScreenUI.SetProgressImmediate(0f, "Mempersiapkan scene...");
                yield return loadingScreenUI.FadeInAsync();
            }

            yield return LoadTargetSceneAsync(targetScene);
        }

        private IEnumerator LoadTargetSceneAsync(string targetScene)
        {
            if (!Application.CanStreamedLevelBeLoaded(targetScene))
            {
                Debug.LogError($"[SceneLoader] Cannot load '{targetScene}'. Verify EditorBuildSettings.");
                _isLoading = false;
                yield break;
            }

            AsyncOperation asyncOp = SceneManager.LoadSceneAsync(targetScene, LoadSceneMode.Single);
            if (asyncOp == null)
            {
                Debug.LogError($"[SceneLoader] LoadSceneAsync returned null for '{targetScene}'.");
                _isLoading = false;
                yield break;
            }

            asyncOp.allowSceneActivation = false;

            float elapsed = 0f;
            float visualProgress = 0f;

            while (!asyncOp.isDone)
            {
                elapsed += Time.unscaledDeltaTime;

                float normalizedAsync = Mathf.Clamp01(asyncOp.progress / 0.9f);
                float timeCap = minimumLoadingDuration > 0f
                    ? Mathf.Clamp01(elapsed / minimumLoadingDuration)
                    : 1f;

                float targetVisual = Mathf.Min(normalizedAsync, timeCap);
                visualProgress = Mathf.MoveTowards(
                    visualProgress,
                    targetVisual,
                    progressFillSpeed * Time.unscaledDeltaTime
                );

                UpdateProgressUI(visualProgress);

                bool readyToActivate = asyncOp.progress >= 0.9f
                    && elapsed >= minimumLoadingDuration
                    && visualProgress >= 0.995f;

                if (readyToActivate)
                {
                    UpdateProgressUI(1f);

                    if (loadingScreenUI != null)
                    {
                        yield return loadingScreenUI.FadeOutAsync();
                    }

                    asyncOp.allowSceneActivation = true;
                }

                yield return null;
            }

            if (SceneController.HasInstance)
            {
                SceneController.Instance.NotifyTargetSceneActivated(targetScene);
            }
        }

        private void UpdateProgressUI(float normalizedProgress)
        {
            if (loadingProgress != null)
            {
                loadingProgress.SetProgress(normalizedProgress);
            }
            else if (loadingScreenUI != null)
            {
                loadingScreenUI.UpdateDisplay(normalizedProgress, GetFallbackStatus(normalizedProgress));
            }
        }

        private static string GetFallbackStatus(float normalizedProgress)
        {
            if (normalizedProgress < 0.3f) return "Memuat konfigurasi URP Android...";
            if (normalizedProgress < 0.7f) return "Memuat aset scene...";
            if (normalizedProgress < 0.98f) return "Menyiapkan antarmuka...";
            return "Membuka Main Menu...";
        }

        private string ResolveTargetSceneName()
        {
            if (SceneController.HasInstance && !string.IsNullOrEmpty(SceneController.Instance.TargetSceneName))
            {
                return SceneController.Instance.TargetSceneName;
            }

            return SceneNames.MainMenu;
        }

        private void ResolveDependencies()
        {
#if UNITY_2022_2_OR_NEWER
            if (loadingScreenUI == null) loadingScreenUI = FindFirstObjectByType<LoadingScreenUI>();
            if (loadingProgress == null) loadingProgress = FindFirstObjectByType<LoadingProgress>();
#else
            if (loadingScreenUI == null) loadingScreenUI = FindObjectOfType<LoadingScreenUI>();
            if (loadingProgress == null) loadingProgress = FindObjectOfType<LoadingProgress>();
#endif
        }
    }
}
