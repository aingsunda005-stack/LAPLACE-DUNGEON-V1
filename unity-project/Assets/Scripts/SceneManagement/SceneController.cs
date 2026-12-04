using System;
using System.Collections;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Laplace.Game.SceneManagement
{
    /// <summary>
    /// Coordinates scene transitions across the application lifecycle.
    /// Routes all transitions through LoadingScene and prevents duplicate concurrent loads.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SceneController : PersistentSingleton<SceneController>
    {
        public event Action<string> OnSceneTransitionStarted;
        public event Action<string> OnSceneTransitionCompleted;

        public string TargetSceneName { get; private set; } = SceneNames.MainMenu;
        public bool IsTransitioning { get; private set; }

        /// <summary>
        /// Transitions to the specified target scene via LoadingScene.
        /// </summary>
        public void LoadScene(string targetScene, bool allowReloadSameScene = false)
        {
            if (string.IsNullOrWhiteSpace(targetScene))
            {
                Debug.LogError("[SceneController] Target scene name cannot be null or empty.");
                return;
            }

            if (IsTransitioning)
            {
                Debug.LogWarning($"[SceneController] Ignored duplicate load request for '{targetScene}' while transitioning.");
                return;
            }

            string activeScene = SceneManager.GetActiveScene().name;
            if (!allowReloadSameScene && activeScene == targetScene)
            {
                Debug.Log($"[SceneController] Scene '{targetScene}' is already active.");
                return;
            }

            if (!Application.CanStreamedLevelBeLoaded(targetScene))
            {
                Debug.LogError($"[SceneController] Scene '{targetScene}' is not in Build Settings.");
                return;
            }

            TargetSceneName = targetScene;
            IsTransitioning = true;
            OnSceneTransitionStarted?.Invoke(targetScene);

            StartCoroutine(LoadLoadingSceneRoutine());
        }

        /// <summary>
        /// Invoked by SceneLoader once the target scene finishes activating.
        /// </summary>
        internal void NotifyTargetSceneActivated(string sceneName)
        {
            IsTransitioning = false;
            OnSceneTransitionCompleted?.Invoke(sceneName);
        }

        private IEnumerator LoadLoadingSceneRoutine()
        {
            if (SceneManager.GetActiveScene().name == SceneNames.Loading)
            {
                yield break;
            }

            AsyncOperation loadingSceneOp = SceneManager.LoadSceneAsync(SceneNames.Loading, LoadSceneMode.Single);
            if (loadingSceneOp == null)
            {
                Debug.LogError("[SceneController] Failed to start async load of LoadingScene.");
                IsTransitioning = false;
                yield break;
            }

            while (!loadingSceneOp.isDone)
            {
                yield return null;
            }
        }
    }
}
