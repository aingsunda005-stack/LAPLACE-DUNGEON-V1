using System.Collections;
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
