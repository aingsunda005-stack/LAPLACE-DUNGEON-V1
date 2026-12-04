import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE3_CORE_SCRIPT_GUIDS = {
  MainMenuManager: 'e5000000000000000000000000000001',
  LobbyManager: 'e5000000000000000000000000000002',
  CharacterManager: 'e5000000000000000000000000000003',
  LobbyEnvironmentManager: 'e5000000000000000000000000000004',
  LobbyUIController: 'e5000000000000000000000000000005',
  LobbyNavigation: 'e5000000000000000000000000000006',
  MenuTransitionController: 'e5000000000000000000000000000007',
  BackgroundAnimationController: 'e5000000000000000000000000000008',
  LobbyLightingController: 'e5000000000000000000000000000009',
} as const;

export const UNITY_STAGE3_CORE_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // MANAGERS
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/Managers/MainMenuManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.MainMenuManager,
    summary: 'Orchestrates the Battle Royale Main Menu entry after Stage 2 login, initializes lobby subsystems, and coordinates PLAY mode navigation.',
    content: `using System;
using Laplace.Game.Account;
using Laplace.Game.Lobby.Controllers;
using Laplace.Game.Profile;
using UnityEngine;

namespace Laplace.Game.Lobby.Managers
{
    /// <summary>
    /// Entry coordinator for the Stage 3 Main Menu & 3D Lobby.
    /// Connects authenticated Stage 2 player profile state with Stage 3 UI & 3D showcase.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MainMenuManager : MonoBehaviour
    {
        [Header("Core Lobby Subsystems")]
        [SerializeField] private LobbyManager lobbyManager;
        [SerializeField] private LobbyNavigation lobbyNavigation;
        [SerializeField] private LobbyUIController lobbyUIController;

        public event Action<string> OnModeSelectionConfirmed;
        public string SelectedGameModeId { get; private set; } = "battle_royale_squad";
        public bool IsLobbyReady { get; private set; }

        private void Awake()
        {
            ResolveReferences();
        }

        private void Start()
        {
            InitializeMainMenu();
        }

        public void InitializeMainMenu()
        {
            if (AuthManager.HasInstance && !AuthManager.Instance.IsAuthenticated)
            {
                Debug.Log("[MainMenuManager] No authenticated Firebase session found; waiting for Stage 2 login or guest showcase.");
            }

            if (lobbyManager != null)
            {
                lobbyManager.InitializeLobby();
            }

            if (ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null && lobbyUIController != null)
            {
                lobbyUIController.BindPlayerSummary(ProfileManager.Instance.CurrentProfile);
            }

            if (lobbyNavigation != null)
            {
                lobbyNavigation.NavigateTo(LobbySection.Home, immediate: true);
            }

            IsLobbyReady = true;
        }

        public void SelectModeAndPrepareMatchmakingNavigation(string modeId)
        {
            if (string.IsNullOrWhiteSpace(modeId))
            {
                return;
            }

            SelectedGameModeId = modeId;
            Debug.Log($"[MainMenuManager] Mode '{modeId}' prepared for Stage 4 Matchmaking transition (no matchmaking implemented in Stage 3).");
            OnModeSelectionConfirmed?.Invoke(modeId);
        }

        private void ResolveReferences()
        {
#if UNITY_2022_2_OR_NEWER
            if (lobbyManager == null) lobbyManager = FindFirstObjectByType<LobbyManager>();
            if (lobbyNavigation == null) lobbyNavigation = FindFirstObjectByType<LobbyNavigation>();
            if (lobbyUIController == null) lobbyUIController = FindFirstObjectByType<LobbyUIController>();
#else
            if (lobbyManager == null) lobbyManager = FindObjectOfType<LobbyManager>();
            if (lobbyNavigation == null) lobbyNavigation = FindObjectOfType<LobbyNavigation>();
            if (lobbyUIController == null) lobbyUIController = FindObjectOfType<LobbyUIController>();
#endif
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Managers/LobbyManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.LobbyManager,
    summary: 'Central decoupled hub coordinating CharacterManager, LobbyEnvironmentManager, LobbyCameraController, and LobbyNavigation.',
    content: `using System;
using Laplace.Game.Lobby.Camera;
using Laplace.Game.Lobby.Controllers;
using Laplace.Game.Lobby.Environment;
using UnityEngine;

namespace Laplace.Game.Lobby.Managers
{
    /// <summary>
    /// Central modular coordinator for the 3D Battle Royale Lobby.
    /// Subsystems communicate via events to prevent tight circular dependencies.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyManager : MonoBehaviour
    {
        [Header("Modular Subsystems")]
        [SerializeField] private LobbyNavigation navigation;
        [SerializeField] private LobbyCameraController cameraController;
        [SerializeField] private CharacterManager characterManager;
        [SerializeField] private LobbyEnvironmentManager environmentManager;
        [SerializeField] private LobbyLightingController lightingController;

        public event Action OnLobbyInitialized;
        public bool IsInitialized { get; private set; }

        private void OnEnable()
        {
            if (navigation != null)
            {
                navigation.OnSectionChanged += HandleSectionChanged;
            }
        }

        private void OnDisable()
        {
            if (navigation != null)
            {
                navigation.OnSectionChanged -= HandleSectionChanged;
            }
        }

        public void InitializeLobby()
        {
            if (IsInitialized)
            {
                return;
            }

            if (environmentManager != null)
            {
                environmentManager.InitializeEnvironment();
            }

            if (lightingController != null)
            {
                lightingController.ApplyQualityOptimizedLighting();
            }

            if (characterManager != null)
            {
                characterManager.SpawnSelectedOrDefaultCharacter();
            }

            if (cameraController != null)
            {
                cameraController.FocusSection(LobbySection.Home, immediate: true);
            }

            IsInitialized = true;
            OnLobbyInitialized?.Invoke();
        }

        private void HandleSectionChanged(LobbySection previousSection, LobbySection nextSection)
        {
            if (cameraController != null)
            {
                cameraController.FocusSection(nextSection, immediate: false);
            }

            if (characterManager != null)
            {
                bool allowOrbitControl = nextSection == LobbySection.Home || nextSection == LobbySection.Character;
                characterManager.SetPreviewRotationEnabled(allowOrbitControl);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Managers/CharacterManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.CharacterManager,
    summary: 'Spawns replaceable 3D character prefabs on the lobby pedestal, separates preview rigs from gameplay, and drives character switching.',
    content: `using System;
using System.Collections.Generic;
using Laplace.Game.Lobby.Characters;
using UnityEngine;

namespace Laplace.Game.Lobby.Managers
{
    /// <summary>
    /// Manages 3D character prefabs displayed in the Lobby showcase.
    /// Keeps preview character models strictly isolated from gameplay prefabs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterManager : MonoBehaviour
    {
        private const string PlayerPrefsCharacterKey = "Laplace_Lobby_SelectedCharacterId";

        [Header("Catalog & Anchor")]
        [SerializeField] private CharacterCatalogData catalogData;
        [SerializeField] private Transform characterSpawnAnchor;

        [Header("Preview Settings")]
        [SerializeField] private string defaultCharacterId = "vanguard_01";
        [SerializeField] private bool startWithWeaponEquipped = true;

        public event Action<CharacterCatalogData.CharacterEntry> OnActiveCharacterChanged;

        public CharacterCatalogData.CharacterEntry ActiveEntry { get; private set; }
        public GameObject ActiveCharacterInstance { get; private set; }
        public CharacterPreviewController ActivePreviewController { get; private set; }

        private readonly Dictionary<string, GameObject> _pooledCharacterInstances = new Dictionary<string, GameObject>();

        public void SpawnSelectedOrDefaultCharacter()
        {
            string savedId = PlayerPrefs.GetString(PlayerPrefsCharacterKey, defaultCharacterId);
            SelectCharacter(savedId);
        }

        public void SelectCharacter(string characterId)
        {
            if (catalogData == null || catalogData.characters == null || catalogData.characters.Count == 0)
            {
                Debug.LogWarning("[CharacterManager] CharacterCatalogData is empty or unassigned.");
                return;
            }

            CharacterCatalogData.CharacterEntry entry = catalogData.FindById(characterId) ?? catalogData.characters[0];
            if (entry == null)
            {
                return;
            }

            SwapPreviewPrefab(entry);
            ActiveEntry = entry;

            PlayerPrefs.SetString(PlayerPrefsCharacterKey, entry.characterId);
            PlayerPrefs.Save();

            OnActiveCharacterChanged?.Invoke(entry);
        }

        public void CycleNextCharacter()
        {
            if (catalogData == null || catalogData.characters == null || catalogData.characters.Count == 0)
            {
                return;
            }

            int currentIndex = catalogData.characters.FindIndex(c => ActiveEntry != null && c.characterId == ActiveEntry.characterId);
            int nextIndex = (currentIndex + 1) % catalogData.characters.Count;
            SelectCharacter(catalogData.characters[nextIndex].characterId);
        }

        public void SetPreviewRotationEnabled(bool enabled)
        {
            if (ActivePreviewController != null)
            {
                ActivePreviewController.SetRotationInputEnabled(enabled);
            }
        }

        public void SetWeaponIdleMode(bool equipped)
        {
            startWithWeaponEquipped = equipped;
            if (ActivePreviewController != null)
            {
                ActivePreviewController.SetWeaponHoldingIdle(equipped);
            }
        }

        public void ResetPreviewRotation()
        {
            if (ActivePreviewController != null)
            {
                ActivePreviewController.ResetRotationSmoothly();
            }
        }

        private void SwapPreviewPrefab(CharacterCatalogData.CharacterEntry entry)
        {
            if (ActiveCharacterInstance != null)
            {
                ActiveCharacterInstance.SetActive(false);
            }

            if (entry.previewPrefab == null)
            {
                Debug.LogWarning($"[CharacterManager] Preview Prefab missing for '{entry.displayName}'. Attach an FBX/Prefab in CharacterCatalogData.");
                return;
            }

            if (!_pooledCharacterInstances.TryGetValue(entry.characterId, out GameObject instance) || instance == null)
            {
                Transform parent = characterSpawnAnchor != null ? characterSpawnAnchor : transform;
                instance = Instantiate(entry.previewPrefab, parent.position, parent.rotation, parent);
                instance.name = $"Preview_{entry.characterId}";
                _pooledCharacterInstances[entry.characterId] = instance;
            }

            instance.SetActive(true);
            ActiveCharacterInstance = instance;
            ActivePreviewController = instance.GetComponent<CharacterPreviewController>();

            if (ActivePreviewController == null)
            {
                ActivePreviewController = instance.AddComponent<CharacterPreviewController>();
            }

            ActivePreviewController.PlayPreviewEntryTransition(entry.supportsWeaponIdle && startWithWeaponEquipped);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Managers/LobbyEnvironmentManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.LobbyEnvironmentManager,
    summary: 'Manages 3D lobby environment, LOD biases, GPU instancing, object-pooled particles, and Stage 1 GraphicsManager quality integration.',
    content: `using System.Collections.Generic;
using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;

namespace Laplace.Game.Lobby.Managers
{
    /// <summary>
    /// Controls the 3D Lobby architectural environment, Android LOD optimization,
    /// GPU instancing for repeated props, and object pooling for ambient particle effects.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyEnvironmentManager : MonoBehaviour
    {
        [Header("3D Environment References")]
        [SerializeField] private GameObject lobbyPlatformRoot;
        [SerializeField] private LODGroup[] environmentLodGroups;
        [SerializeField] private MeshRenderer[] instancedDecorRenderers;

        [Header("Object-Pooled Ambient Particles")]
        [SerializeField] private ParticleSystem ambientDustPrefab;
        [SerializeField, Range(1, 8)] private int maxPooledParticleSystems = 4;
        [SerializeField] private Transform[] particleAnchorPoints;

        private readonly List<ParticleSystem> _particlePool = new List<ParticleSystem>();
        private bool _isInitialized;

        private void OnEnable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged += HandleGraphicsQualityChanged;
            }
        }

        private void OnDisable()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.OnQualityChanged -= HandleGraphicsQualityChanged;
            }
        }

        public void InitializeEnvironment()
        {
            if (_isInitialized)
            {
                return;
            }

            _isInitialized = true;
            ConfigureGpuInstancing();
            BuildParticlePool();

            QualityPreset preset = GraphicsManager.HasInstance
                ? GraphicsManager.Instance.CurrentPreset
                : QualityPreset.Medium;

            ApplyAndroidEnvironmentOptimization(preset);
        }

        private void HandleGraphicsQualityChanged(QualityPreset preset, GraphicsManager.QualityRuntimeSnapshot snapshot)
        {
            ApplyAndroidEnvironmentOptimization(preset);
        }

        public void ApplyAndroidEnvironmentOptimization(QualityPreset preset)
        {
            float lodBias = preset switch
            {
                QualityPreset.Low => 0.65f,
                QualityPreset.Medium => 1.0f,
                QualityPreset.High => 1.4f,
                _ => 1.0f
            };
            QualitySettings.lodBias = lodBias;

            int activeParticleCount = preset switch
            {
                QualityPreset.Low => 1,
                QualityPreset.Medium => Mathf.Min(2, _particlePool.Count),
                QualityPreset.High => _particlePool.Count,
                _ => Mathf.Min(2, _particlePool.Count)
            };

            for (int i = 0; i < _particlePool.Count; i++)
            {
                ParticleSystem ps = _particlePool[i];
                if (ps == null) continue;

                bool shouldPlay = i < activeParticleCount;
                ps.gameObject.SetActive(shouldPlay);
                if (shouldPlay && !ps.isPlaying)
                {
                    ps.Play();
                }
            }
        }

        private void ConfigureGpuInstancing()
        {
            if (instancedDecorRenderers == null)
            {
                return;
            }

            for (int i = 0; i < instancedDecorRenderers.Length; i++)
            {
                MeshRenderer mr = instancedDecorRenderers[i];
                if (mr != null && mr.sharedMaterial != null)
                {
                    mr.sharedMaterial.enableInstancing = true;
                }
            }
        }

        private void BuildParticlePool()
        {
            if (ambientDustPrefab == null || particleAnchorPoints == null)
            {
                return;
            }

            int count = Mathf.Min(maxPooledParticleSystems, particleAnchorPoints.Length);
            for (int i = 0; i < count; i++)
            {
                if (particleAnchorPoints[i] == null) continue;
                ParticleSystem pooled = Instantiate(
                    ambientDustPrefab,
                    particleAnchorPoints[i].position,
                    Quaternion.identity,
                    particleAnchorPoints[i]
                );
                pooled.gameObject.SetActive(false);
                _particlePool.Add(pooled);
            }
        }
    }
}
`,
  },

  // =========================================================================
  // CONTROLLERS & NAVIGATION
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/Controllers/LobbyNavigation.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.LobbyNavigation,
    summary: 'Manages Main Menu sections (Home, PlayModeSelect, Character, Inventory, Shop, Settings, Friends, Party) with history stack & Android Back button.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Controllers
{
    public enum LobbySection
    {
        Home = 0,
        PlayModeSelect = 1,
        Character = 2,
        Inventory = 3,
        Shop = 4,
        Settings = 5,
        Friends = 6,
        Party = 7
    }

    /// <summary>
    /// Handles navigation state, section history stack, and Android hardware Back navigation.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyNavigation : MonoBehaviour
    {
        public event Action<LobbySection, LobbySection> OnSectionChanged;

        public LobbySection CurrentSection { get; private set; } = LobbySection.Home;
        private readonly Stack<LobbySection> _history = new Stack<LobbySection>();

        private void Update()
        {
            if (Keyboard.current != null && Keyboard.current.escapeKey.wasPressedThisFrame)
            {
                NavigateBack();
            }
        }

        public void NavigateTo(LobbySection nextSection, bool immediate = false)
        {
            if (!immediate && CurrentSection == nextSection)
            {
                return;
            }

            LobbySection previous = CurrentSection;
            if (nextSection != LobbySection.Home && previous != nextSection)
            {
                _history.Push(previous);
            }
            else if (nextSection == LobbySection.Home)
            {
                _history.Clear();
            }

            CurrentSection = nextSection;
            OnSectionChanged?.Invoke(previous, nextSection);
        }

        public void NavigateBack()
        {
            if (CurrentSection == LobbySection.Home)
            {
                return;
            }

            LobbySection destination = _history.Count > 0 ? _history.Pop() : LobbySection.Home;
            LobbySection previous = CurrentSection;
            CurrentSection = destination;
            OnSectionChanged?.Invoke(previous, destination);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Controllers/MenuTransitionController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.MenuTransitionController,
    summary: 'Executes smooth CanvasGroup fade + RectTransform slide transitions between Main Menu panels.',
    content: `using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.Controllers
{
    /// <summary>
    /// Smoothly animates UI panel transitions using CanvasGroup alpha & local anchored slide offsets.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MenuTransitionController : MonoBehaviour
    {
        [System.Serializable]
        public sealed class SectionPanelBinding
        {
            public LobbySection section;
            public CanvasGroup canvasGroup;
        }

        [SerializeField] private List<SectionPanelBinding> panelBindings = new List<SectionPanelBinding>();
        [SerializeField, Range(0.08f, 0.6f)] private float transitionDuration = 0.2f;
        [SerializeField] private float slideOffsetPixels = 28f;

        private Coroutine _activeTransition;

        public void TransitionTo(LobbySection targetSection, bool immediate = false)
        {
            if (_activeTransition != null)
            {
                StopCoroutine(_activeTransition);
                _activeTransition = null;
            }

            if (immediate)
            {
                ApplyImmediate(targetSection);
                return;
            }

            _activeTransition = StartCoroutine(TransitionRoutine(targetSection));
        }

        private void ApplyImmediate(LobbySection targetSection)
        {
            for (int i = 0; i < panelBindings.Count; i++)
            {
                SectionPanelBinding binding = panelBindings[i];
                if (binding.canvasGroup == null) continue;

                bool visible = binding.section == targetSection;
                binding.canvasGroup.gameObject.SetActive(visible);
                binding.canvasGroup.alpha = visible ? 1f : 0f;
                binding.canvasGroup.interactable = visible;
                binding.canvasGroup.blocksRaycasts = visible;
            }
        }

        private IEnumerator TransitionRoutine(LobbySection targetSection)
        {
            CanvasGroup incoming = null;
            var outgoingList = new List<CanvasGroup>();

            for (int i = 0; i < panelBindings.Count; i++)
            {
                SectionPanelBinding binding = panelBindings[i];
                if (binding.canvasGroup == null) continue;

                if (binding.section == targetSection)
                {
                    incoming = binding.canvasGroup;
                }
                else if (binding.canvasGroup.gameObject.activeSelf && binding.canvasGroup.alpha > 0.01f)
                {
                    outgoingList.Add(binding.canvasGroup);
                }
                else
                {
                    binding.canvasGroup.gameObject.SetActive(false);
                }
            }

            float elapsed = 0f;
            if (incoming != null)
            {
                incoming.gameObject.SetActive(true);
                incoming.alpha = 0f;
                incoming.interactable = false;
                incoming.blocksRaycasts = false;
            }

            RectTransform incomingRect = incoming != null ? incoming.transform as RectTransform : null;
            Vector2 targetAnchoredPos = incomingRect != null ? incomingRect.anchoredPosition : Vector2.zero;

            while (elapsed < transitionDuration)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(elapsed / transitionDuration));

                for (int i = 0; i < outgoingList.Count; i++)
                {
                    outgoingList[i].alpha = 1f - t;
                    outgoingList[i].interactable = false;
                    outgoingList[i].blocksRaycasts = false;
                }

                if (incoming != null)
                {
                    incoming.alpha = t;
                    if (incomingRect != null)
                    {
                        incomingRect.anchoredPosition = targetAnchoredPos + new Vector2(Mathf.Lerp(slideOffsetPixels, 0f, t), 0f);
                    }
                }

                yield return null;
            }

            for (int i = 0; i < outgoingList.Count; i++)
            {
                outgoingList[i].alpha = 0f;
                outgoingList[i].gameObject.SetActive(false);
            }

            if (incoming != null)
            {
                incoming.alpha = 1f;
                incoming.interactable = true;
                incoming.blocksRaycasts = true;
                if (incomingRect != null)
                {
                    incomingRect.anchoredPosition = targetAnchoredPos;
                }
            }

            _activeTransition = null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Controllers/LobbyUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.LobbyUIController,
    summary: 'Wires PLAY, CHARACTER, INVENTORY, SHOP, SETTINGS, FRIENDS, and PARTY buttons with scale press animations and Stage 2 PlayerData summary.',
    content: `using Laplace.Game.Lobby.Managers;
using Laplace.Game.Profile;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.Controllers
{
    /// <summary>
    /// Controls the Battle Royale Main Menu HUD, binds all functional menu buttons,
    /// updates active tab states, and displays the signed-in Stage 2 player badge.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyUIController : MonoBehaviour
    {
        [Header("Navigation & Transition")]
        [SerializeField] private LobbyNavigation navigation;
        [SerializeField] private MenuTransitionController transitionController;

        [Header("Primary Action & Menu Buttons")]
        [SerializeField] private Button playButton;
        [SerializeField] private Button characterButton;
        [SerializeField] private Button inventoryButton;
        [SerializeField] private Button shopButton;
        [SerializeField] private Button settingsButton;
        [SerializeField] private Button friendsButton;
        [SerializeField] private Button partyButton;
        [SerializeField] private Button backToLobbyButton;

        [Header("Player Profile Summary HUD")]
        [SerializeField] private Text playerNicknameText;
        [SerializeField] private Text playerIdText;
        [SerializeField] private Text playerLevelText;

        private void Awake()
        {
            BindButton(playButton, LobbySection.PlayModeSelect);
            BindButton(characterButton, LobbySection.Character);
            BindButton(inventoryButton, LobbySection.Inventory);
            BindButton(shopButton, LobbySection.Shop);
            BindButton(settingsButton, LobbySection.Settings);
            BindButton(friendsButton, LobbySection.Friends);
            BindButton(partyButton, LobbySection.Party);

            if (backToLobbyButton != null)
            {
                backToLobbyButton.onClick.AddListener(HandleBackClicked);
            }
        }

        private void OnEnable()
        {
            if (navigation != null)
            {
                navigation.OnSectionChanged += HandleSectionChanged;
            }
        }

        private void OnDisable()
        {
            if (navigation != null)
            {
                navigation.OnSectionChanged -= HandleSectionChanged;
            }
        }

        public void BindPlayerSummary(PlayerData profile)
        {
            if (profile == null) return;

            if (playerNicknameText != null) playerNicknameText.text = profile.Nickname;
            if (playerIdText != null) playerIdText.text = $"ID: {profile.PlayerId}";
            if (playerLevelText != null) playerLevelText.text = $"Lv.{profile.AccountLevel}";
        }

        private void BindButton(Button button, LobbySection section)
        {
            if (button == null) return;
            button.onClick.AddListener(() =>
            {
                if (navigation != null)
                {
                    navigation.NavigateTo(section);
                }
            });
        }

        private void HandleBackClicked()
        {
            if (navigation != null)
            {
                navigation.NavigateTo(LobbySection.Home);
            }
        }

        private void HandleSectionChanged(LobbySection previous, LobbySection current)
        {
            if (transitionController != null)
            {
                transitionController.TransitionTo(current);
            }

            if (backToLobbyButton != null)
            {
                backToLobbyButton.gameObject.SetActive(current != LobbySection.Home);
            }
        }
    }
}
`,
  },

  // =========================================================================
  // ENVIRONMENT
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/Environment/BackgroundAnimationController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.BackgroundAnimationController,
    summary: 'Drives animated skybox rotation, drifting cloud layers, and animated tactical gantry props in the 3D Lobby background.',
    content: `using UnityEngine;

namespace Laplace.Game.Lobby.Environment
{
    /// <summary>
    /// Animates the 3D Lobby skybox rotation, moving cloud transforms, and subtle environment prop motion.
    /// Zero per-frame heap allocations for steady Android performance.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class BackgroundAnimationController : MonoBehaviour
    {
        [Header("Animated Skybox")]
        [SerializeField] private Material dynamicSkyboxMaterial;
        [SerializeField, Range(0f, 5f)] private float skyboxRotationSpeed = 0.65f;

        [Header("Moving Clouds")]
        [SerializeField] private Transform[] cloudLayerTransforms;
        [SerializeField] private float cloudDriftSpeed = 0.8f;
        [SerializeField] private float cloudWrapRange = 45f;

        [Header("Animated Environment Props")]
        [SerializeField] private Transform[] rotatingRadarOrRingProps;
        [SerializeField] private float propAngularSpeed = 14f;

        private static readonly int RotationShaderId = Shader.PropertyToID("_Rotation");
        private float _skyboxAngle;

        private void Update()
        {
            float dt = Time.deltaTime;
            AnimateSkybox(dt);
            AnimateClouds(dt);
            AnimateEnvironmentProps(dt);
        }

        private void AnimateSkybox(float dt)
        {
            if (dynamicSkyboxMaterial == null || !dynamicSkyboxMaterial.HasProperty(RotationShaderId))
            {
                return;
            }

            _skyboxAngle = (_skyboxAngle + skyboxRotationSpeed * dt) % 360f;
            dynamicSkyboxMaterial.SetFloat(RotationShaderId, _skyboxAngle);
        }

        private void AnimateClouds(float dt)
        {
            if (cloudLayerTransforms == null) return;

            for (int i = 0; i < cloudLayerTransforms.Length; i++)
            {
                Transform cloud = cloudLayerTransforms[i];
                if (cloud == null) continue;

                Vector3 pos = cloud.localPosition;
                pos.x += cloudDriftSpeed * (1f + (i % 2) * 0.25f) * dt;
                if (pos.x > cloudWrapRange)
                {
                    pos.x = -cloudWrapRange;
                }
                cloud.localPosition = pos;
            }
        }

        private void AnimateEnvironmentProps(float dt)
        {
            if (rotatingRadarOrRingProps == null) return;

            for (int i = 0; i < rotatingRadarOrRingProps.Length; i++)
            {
                Transform prop = rotatingRadarOrRingProps[i];
                if (prop != null)
                {
                    prop.Rotate(Vector3.up, propAngularSpeed * dt, Space.Self);
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Environment/LobbyLightingController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CORE_SCRIPT_GUIDS.LobbyLightingController,
    summary: 'Manages dynamic 3-point Lobby lighting (warm key, cool ambient sky/ground fill, tactical rim light) scaled for Android quality tiers.',
    content: `using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;

namespace Laplace.Game.Lobby.Environment
{
    /// <summary>
    /// Controls dynamic lobby lights, atmospheric ambient gradient, and Android shadow budgets.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyLightingController : MonoBehaviour
    {
        [Header("Three-Point Rig")]
        [SerializeField] private Light keyDirectionalLight;
        [SerializeField] private Light rimAccentLight;
        [SerializeField] private float baseKeyIntensity = 1.25f;
        [SerializeField] private float rimPulseAmplitude = 0.22f;
        [SerializeField] private float rimPulseSpeed = 1.1f;

        [Header("Ambient Colors")]
        [SerializeField] private Color skyAmbientColor = new Color(0.16f, 0.24f, 0.38f, 1f);
        [SerializeField] private Color equatorAmbientColor = new Color(0.07f, 0.11f, 0.18f, 1f);
        [SerializeField] private Color groundAmbientColor = new Color(0.03f, 0.04f, 0.07f, 1f);

        private float _baseRimIntensity = 1.6f;

        private void Awake()
        {
            if (rimAccentLight != null)
            {
                _baseRimIntensity = rimAccentLight.intensity;
            }
        }

        private void Update()
        {
            if (rimAccentLight != null && rimAccentLight.enabled)
            {
                rimAccentLight.intensity = _baseRimIntensity + Mathf.Sin(Time.time * rimPulseSpeed) * rimPulseAmplitude;
            }
        }

        public void ApplyQualityOptimizedLighting()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = skyAmbientColor;
            RenderSettings.ambientEquatorColor = equatorAmbientColor;
            RenderSettings.ambientGroundColor = groundAmbientColor;

            QualityPreset preset = GraphicsManager.HasInstance
                ? GraphicsManager.Instance.CurrentPreset
                : QualityPreset.Medium;

            if (keyDirectionalLight != null)
            {
                keyDirectionalLight.intensity = baseKeyIntensity;
                keyDirectionalLight.shadows = preset == QualityPreset.Low
                    ? LightShadows.Hard
                    : LightShadows.Soft;
            }

            if (rimAccentLight != null)
            {
                rimAccentLight.enabled = preset != QualityPreset.Low;
            }
        }
    }
}
`,
  },
];
