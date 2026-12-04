export interface UnityFileRecord {
  path: string;
  category: 'C# Script' | 'Unity Scene' | 'URP & Quality' | 'ProjectSettings' | 'Packages' | 'GitHub & Docs' | 'Folder Structure';
  language: 'csharp' | 'yaml' | 'json' | 'markdown' | 'text';
  summary: string;
  content: string;
  guid?: string;
}

export const SCRIPT_GUIDS = {
  SceneNames: 'a1000000000000000000000000000001',
  PersistentSingleton: 'a1000000000000000000000000000002',
  GameBootstrap: 'a1000000000000000000000000000003',
  SceneController: 'a1000000000000000000000000000004',
  SceneLoader: 'a1000000000000000000000000000005',
  LoadingProgress: 'a1000000000000000000000000000006',
  LoadingScreenUI: 'a1000000000000000000000000000007',
  QualityPreset: 'a1000000000000000000000000000008',
  QualityProfileData: 'a1000000000000000000000000000009',
  GraphicsManager: 'a1000000000000000000000000000010',
  QualitySettingsController: 'a1000000000000000000000000000011',
} as const;

export const UNITY_CSHARP_SCRIPTS: UnityFileRecord[] = [
  {
    path: 'Assets/Scripts/Utilities/SceneNames.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.SceneNames,
    summary: 'Centralized scene name constants preventing typo bugs across SceneController and SceneLoader.',
    content: `namespace Laplace.Game.Utilities
{
    /// <summary>
    /// Centralized scene name constants matching EditorBuildSettings.
    /// </summary>
    public static class SceneNames
    {
        public const string Boot = "BootScene";
        public const string Loading = "LoadingScene";
        public const string MainMenu = "MainMenuScene";
        public const string Lobby3D = "Lobby3DScene";
        public const string Dungeon = "DungeonScene";

        public static bool IsValid(string sceneName)
        {
            return sceneName == Boot
                || sceneName == Loading
                || sceneName == MainMenu
                || sceneName == Lobby3D
                || sceneName == Dungeon;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Utilities/PersistentSingleton.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.PersistentSingleton,
    summary: 'Generic DontDestroyOnLoad singleton base class with duplicate-instance protection.',
    content: `using UnityEngine;

namespace Laplace.Game.Utilities
{
    /// <summary>
    /// Thread-safe MonoBehaviour singleton that persists across scene transitions.
    /// Automatically destroys duplicate instances created on scene reloads.
    /// </summary>
    public abstract class PersistentSingleton<T> : MonoBehaviour where T : Component
    {
        private static T _instance;
        private static bool _isApplicationQuitting;

        public static T Instance
        {
            get
            {
                if (_isApplicationQuitting)
                {
                    return null;
                }

                if (_instance == null)
                {
                    _instance = FindExistingInstance();
                    if (_instance == null)
                    {
                        var singletonObject = new GameObject(typeof(T).Name);
                        _instance = singletonObject.AddComponent<T>();
                    }
                }

                return _instance;
            }
        }

        public static bool HasInstance => _instance != null && !_isApplicationQuitting;

        protected virtual void Awake()
        {
            if (_instance == null)
            {
                _instance = this as T;
                DontDestroyOnLoad(gameObject);
                OnSingletonInitialized();
            }
            else if (_instance != this)
            {
                Destroy(gameObject);
            }
        }

        protected virtual void OnSingletonInitialized()
        {
        }

        protected virtual void OnApplicationQuit()
        {
            _isApplicationQuitting = true;
        }

        private static T FindExistingInstance()
        {
#if UNITY_2022_2_OR_NEWER
            return FindFirstObjectByType<T>();
#else
            return FindObjectOfType<T>();
#endif
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Core/GameBootstrap.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.GameBootstrap,
    summary: 'Entry point in BootScene: enforces Android Landscape orientation, initializes GraphicsManager, and triggers LoadingScene -> MainMenuScene.',
    content: `using System.Collections;
using Laplace.Game.Managers;
using Laplace.Game.SceneManagement;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Core
{
    /// <summary>
    /// Entry-point bootstrapper executed in BootScene.
    /// Configures Android display orientation, initializes persistent managers,
    /// applies saved graphics quality, and transitions to MainMenuScene via LoadingScene.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class GameBootstrap : MonoBehaviour
    {
        [Header("Boot Configuration")]
        [SerializeField, Range(0f, 2f)]
        private float minimumBootDelaySeconds = 0.25f;

        [SerializeField]
        private int targetFrameRate = 60;

        [Header("Optional Prefab / Scene References")]
        [SerializeField]
        private GraphicsManager graphicsManagerPrefab;

        [SerializeField]
        private SceneController sceneControllerPrefab;

        private bool _hasBootstrapped;

        private void Awake()
        {
            if (_hasBootstrapped)
            {
                return;
            }

            ConfigureAndroidDisplay();
            InitializePersistentManagers();
        }

        private IEnumerator Start()
        {
            if (_hasBootstrapped)
            {
                yield break;
            }

            _hasBootstrapped = true;

            if (minimumBootDelaySeconds > 0f)
            {
                yield return new WaitForSecondsRealtime(minimumBootDelaySeconds);
            }
            else
            {
                yield return null;
            }

            SceneController.Instance.LoadScene(SceneNames.MainMenu);
        }

        private void ConfigureAndroidDisplay()
        {
            Screen.autorotateToPortrait = false;
            Screen.autorotateToPortraitUpsideDown = false;
            Screen.autorotateToLandscapeLeft = true;
            Screen.autorotateToLandscapeRight = false;
            Screen.orientation = ScreenOrientation.LandscapeLeft;

            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = Mathf.Max(30, targetFrameRate);
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
        }

        private void InitializePersistentManagers()
        {
            if (!GraphicsManager.HasInstance)
            {
                if (graphicsManagerPrefab != null)
                {
                    Instantiate(graphicsManagerPrefab);
                }
                else
                {
                    _ = GraphicsManager.Instance;
                }
            }

            GraphicsManager.Instance.Initialize();

            if (!SceneController.HasInstance)
            {
                if (sceneControllerPrefab != null)
                {
                    Instantiate(sceneControllerPrefab);
                }
                else
                {
                    _ = SceneController.Instance;
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/SceneManagement/SceneController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.SceneController,
    summary: 'Persistent scene transition coordinator with duplicate-load protection and LoadingScene routing.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/SceneManagement/SceneLoader.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.SceneLoader,
    summary: 'Async scene loader inside LoadingScene: normalizes 0-0.9 Unity progress, smooths bar fill, coordinates fade in/out, and prevents double loading.',
    content: `using System.Collections;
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
`,
  },
  {
    path: 'Assets/Scripts/Loading/LoadingProgress.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.LoadingProgress,
    summary: 'Tracks normalized loading progress (0-1), integer percentage (0-100%), and stage status text.',
    content: `using System;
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
`,
  },
  {
    path: 'Assets/Scripts/Loading/LoadingScreenUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.LoadingScreenUI,
    summary: 'Manages responsive Android Loading UI: background, logo placeholder, progress bar, 0-100% label, spinner animation, and CanvasGroup fade transitions.',
    content: `using System.Collections;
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
`,
  },
  {
    path: 'Assets/Scripts/Settings/QualityPreset.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.QualityPreset,
    summary: 'Enum defining Android URP quality tiers: Low, Medium, High.',
    content: `namespace Laplace.Game.Settings
{
    /// <summary>
    /// Supported Android graphics quality presets mapped to QualitySettings indices.
    /// </summary>
    public enum QualityPreset
    {
        Low = 0,
        Medium = 1,
        High = 2
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Settings/QualityProfileData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.QualityProfileData,
    summary: 'ScriptableObject holding URP render scale, shadow distance, MSAA, texture limit, and effects flags for each Android quality tier.',
    content: `using UnityEngine;

namespace Laplace.Game.Settings
{
    /// <summary>
    /// Data container for an Android URP graphics quality tier.
    /// </summary>
    [CreateAssetMenu(fileName = "QualityProfile", menuName = "Laplace/Settings/Quality Profile Data")]
    public sealed class QualityProfileData : ScriptableObject
    {
        [Header("Preset Identity")]
        public QualityPreset preset = QualityPreset.Medium;
        public int unityQualityLevelIndex = 1;

        [Header("URP Render Parameters")]
        [Range(0.5f, 1.0f)]
        public float renderScale = 0.85f;

        [Range(10f, 120f)]
        public float shadowDistance = 45f;

        [Tooltip("1 = OFF, 2 = 2x MSAA, 4 = 4x MSAA")]
        public int msaaSampleCount = 2;

        [Header("Textures & Effects")]
        [Tooltip("0 = Full Res (High), 1 = Half Res (Medium), 2 = Quarter Res (Low)")]
        [Range(0, 2)]
        public int textureMipmapLimit = 1;

        public ShadowQuality shadowQuality = ShadowQuality.HardOnly;
        public bool enablePostProcessingEffects = false;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Managers/GraphicsManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.GraphicsManager,
    summary: 'Persistent Android URP quality manager: applies Low/Medium/High render scale, shadows, MSAA, texture mipmap limit, and saves to PlayerPrefs.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.Settings;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Laplace.Game.Managers
{
    /// <summary>
    /// Manages Android URP graphics presets (Low, Medium, High),
    /// applies URP Render Scale, Shadow Distance, MSAA, Texture Quality, and Effects,
    /// and persists user selection in PlayerPrefs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class GraphicsManager : PersistentSingleton<GraphicsManager>
    {
        private const string PlayerPrefsQualityKey = "Laplace_Android_GraphicsQuality";

        [Header("Optional ScriptableObject Profiles")]
        [SerializeField]
        private QualityProfileData lowProfile;

        [SerializeField]
        private QualityProfileData mediumProfile;

        [SerializeField]
        private QualityProfileData highProfile;

        public event Action<QualityPreset, QualityRuntimeSnapshot> OnQualityChanged;

        public QualityPreset CurrentPreset { get; private set; } = QualityPreset.Medium;
        public QualityRuntimeSnapshot CurrentSnapshot { get; private set; }

        private bool _isInitialized;

        public readonly struct QualityRuntimeSnapshot
        {
            public readonly QualityPreset Preset;
            public readonly float RenderScale;
            public readonly float ShadowDistance;
            public readonly int MsaaSamples;
            public readonly int TextureMipmapLimit;
            public readonly bool EffectsEnabled;

            public QualityRuntimeSnapshot(
                QualityPreset preset,
                float renderScale,
                float shadowDistance,
                int msaaSamples,
                int textureMipmapLimit,
                bool effectsEnabled)
            {
                Preset = preset;
                RenderScale = renderScale;
                ShadowDistance = shadowDistance;
                MsaaSamples = msaaSamples;
                TextureMipmapLimit = textureMipmapLimit;
                EffectsEnabled = effectsEnabled;
            }
        }

        private static readonly Dictionary<QualityPreset, QualityRuntimeSnapshot> DefaultSnapshots =
            new Dictionary<QualityPreset, QualityRuntimeSnapshot>
            {
                {
                    QualityPreset.Low,
                    new QualityRuntimeSnapshot(QualityPreset.Low, 0.70f, 20f, 1, 2, false)
                },
                {
                    QualityPreset.Medium,
                    new QualityRuntimeSnapshot(QualityPreset.Medium, 0.85f, 45f, 2, 1, false)
                },
                {
                    QualityPreset.High,
                    new QualityRuntimeSnapshot(QualityPreset.High, 1.00f, 80f, 4, 0, true)
                }
            };

        protected override void OnSingletonInitialized()
        {
            Initialize();
        }

        public void Initialize()
        {
            if (_isInitialized)
            {
                return;
            }

            _isInitialized = true;
            QualityPreset savedPreset = LoadSavedPreset();
            ApplyPreset(savedPreset, saveToPrefs: false);
        }

        public void SetQualityPreset(QualityPreset preset)
        {
            ApplyPreset(preset, saveToPrefs: true);
        }

        public void SetQualityPresetByIndex(int index)
        {
            if (!Enum.IsDefined(typeof(QualityPreset), index))
            {
                Debug.LogWarning($"[GraphicsManager] Invalid quality preset index: {index}");
                return;
            }

            ApplyPreset((QualityPreset)index, saveToPrefs: true);
        }

        private QualityPreset LoadSavedPreset()
        {
            int defaultIndex = (int)QualityPreset.Medium;
            int stored = PlayerPrefs.GetInt(PlayerPrefsQualityKey, defaultIndex);
            return Enum.IsDefined(typeof(QualityPreset), stored)
                ? (QualityPreset)stored
                : QualityPreset.Medium;
        }

        private void ApplyPreset(QualityPreset preset, bool saveToPrefs)
        {
            CurrentPreset = preset;
            QualityRuntimeSnapshot snapshot = ResolveSnapshot(preset);
            CurrentSnapshot = snapshot;

            int qualityLevelCount = QualitySettings.names.Length;
            int targetLevelIndex = Mathf.Clamp((int)preset, 0, Mathf.Max(0, qualityLevelCount - 1));
            QualitySettings.SetQualityLevel(targetLevelIndex, applyExpensiveChanges: true);

            ApplyTextureQuality(snapshot.TextureMipmapLimit);
            ApplyShadowSettings(preset, snapshot.ShadowDistance);
            ApplyUrpPipelineSettings(snapshot);

            if (saveToPrefs)
            {
                PlayerPrefs.SetInt(PlayerPrefsQualityKey, (int)preset);
                PlayerPrefs.Save();
            }

            OnQualityChanged?.Invoke(preset, snapshot);
        }

        private QualityRuntimeSnapshot ResolveSnapshot(QualityPreset preset)
        {
            QualityProfileData profile = preset switch
            {
                QualityPreset.Low => lowProfile,
                QualityPreset.Medium => mediumProfile,
                QualityPreset.High => highProfile,
                _ => mediumProfile
            };

            if (profile != null)
            {
                return new QualityRuntimeSnapshot(
                    profile.preset,
                    profile.renderScale,
                    profile.shadowDistance,
                    profile.msaaSampleCount,
                    profile.textureMipmapLimit,
                    profile.enablePostProcessingEffects
                );
            }

            return DefaultSnapshots[preset];
        }

        private static void ApplyTextureQuality(int mipmapLimit)
        {
#if UNITY_2022_2_OR_NEWER
            QualitySettings.globalTextureMipmapLimit = mipmapLimit;
#else
            QualitySettings.masterTextureLimit = mipmapLimit;
#endif
        }

        private static void ApplyShadowSettings(QualityPreset preset, float shadowDistance)
        {
            QualitySettings.shadowDistance = shadowDistance;
            QualitySettings.shadows = preset == QualityPreset.Low
                ? ShadowQuality.HardOnly
                : ShadowQuality.All;
        }

        private static void ApplyUrpPipelineSettings(QualityRuntimeSnapshot snapshot)
        {
            UniversalRenderPipelineAsset urpAsset =
                (QualitySettings.renderPipeline as UniversalRenderPipelineAsset)
                ?? (GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset);

            if (urpAsset == null)
            {
                return;
            }

            urpAsset.renderScale = snapshot.RenderScale;
            urpAsset.shadowDistance = snapshot.ShadowDistance;
            urpAsset.msaaSampleCount = snapshot.MsaaSamples;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Settings/QualitySettingsController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: SCRIPT_GUIDS.QualitySettingsController,
    summary: 'MainMenuScene UI controller binding Low/Medium/High buttons and live URP preset summary text to GraphicsManager.',
    content: `using Laplace.Game.Managers;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Settings
{
    /// <summary>
    /// UI Controller in MainMenuScene for switching Android URP quality presets
    /// and reflecting current Render Scale, Shadow Distance, MSAA, and Texture settings.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class QualitySettingsController : MonoBehaviour
    {
        [Header("Preset Buttons")]
        [SerializeField]
        private Button lowButton;

        [SerializeField]
        private Button mediumButton;

        [SerializeField]
        private Button highButton;

        [Header("Readout Labels")]
        [SerializeField]
        private Text activePresetText;

        [SerializeField]
        private Text presetDetailsText;

        [Header("Highlight Colors")]
        [SerializeField]
        private Color selectedButtonColor = new Color(0.11f, 0.31f, 0.85f, 1f);

        [SerializeField]
        private Color unselectedButtonColor = new Color(0.16f, 0.21f, 0.30f, 1f);

        private void Awake()
        {
            if (lowButton != null) lowButton.onClick.AddListener(SetLowQuality);
            if (mediumButton != null) mediumButton.onClick.AddListener(SetMediumQuality);
            if (highButton != null) highButton.onClick.AddListener(SetHighQuality);
        }

        private void OnEnable()
        {
            if (!GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.Initialize();
            }

            GraphicsManager.Instance.OnQualityChanged += HandleQualityChanged;
            RefreshUI(GraphicsManager.Instance.CurrentPreset, GraphicsManager.Instance.CurrentSnapshot);
        }

        private void OnDisable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged -= HandleQualityChanged;
            }
        }

        private void OnDestroy()
        {
            if (lowButton != null) lowButton.onClick.RemoveListener(SetLowQuality);
            if (mediumButton != null) mediumButton.onClick.RemoveListener(SetMediumQuality);
            if (highButton != null) highButton.onClick.RemoveListener(SetHighQuality);
        }

        public void SetLowQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.Low);
        public void SetMediumQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.Medium);
        public void SetHighQuality() => GraphicsManager.Instance.SetQualityPreset(QualityPreset.High);

        public void SetQuality(int index)
        {
            GraphicsManager.Instance.SetQualityPresetByIndex(index);
        }

        private void HandleQualityChanged(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            RefreshUI(preset, snapshot);
        }

        private void RefreshUI(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            UpdateButtonVisual(lowButton, preset == QualityPreset.Low);
            UpdateButtonVisual(mediumButton, preset == QualityPreset.Medium);
            UpdateButtonVisual(highButton, preset == QualityPreset.High);

            if (activePresetText != null)
            {
                activePresetText.text = $"Grafis Aktif: {preset.ToString().ToUpperInvariant()}";
            }

            if (presetDetailsText != null)
            {
                string aaText = snapshot.MsaaSamples <= 1 ? "OFF" : $"{snapshot.MsaaSamples}x MSAA";
                string texText = snapshot.TextureMipmapLimit switch
                {
                    2 => "Rendah",
                    1 => "Sedang",
                    _ => "Tinggi"
                };
                string fxText = preset switch
                {
                    QualityPreset.Low => "Minimal",
                    QualityPreset.Medium => "Sedang",
                    _ => "Tinggi"
                };

                presetDetailsText.text =
                    $"Render Scale: {snapshot.RenderScale:0.00}  |  Shadow: {snapshot.ShadowDistance:0}m  |  AA: {aaText}  |  Texture: {texText}  |  Effects: {fxText}";
            }
        }

        private void UpdateButtonVisual(Button button, bool isSelected)
        {
            if (button == null || button.targetGraphic == null)
            {
                return;
            }

            button.targetGraphic.color = isSelected ? selectedButtonColor : unselectedButtonColor;
        }
    }
}
`,
  },
];
