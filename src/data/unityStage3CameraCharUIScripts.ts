import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE3_CAMERA_CHAR_UI_GUIDS = {
  LobbyCameraController: 'e5000000000000000000000000000010',
  CharacterCamera: 'e5000000000000000000000000000011',
  CameraTransition: 'e5000000000000000000000000000012',
  CharacterPreviewController: 'e5000000000000000000000000000013',
  CharacterCatalogData: 'e5000000000000000000000000000014',
  FriendsUIManager: 'e5000000000000000000000000000015',
  PartyUIManager: 'e5000000000000000000000000000016',
  InventoryUIManager: 'e5000000000000000000000000000017',
  ShopUIManager: 'e5000000000000000000000000000018',
  ExtendedSettingsUI: 'e5000000000000000000000000000019',
  PlayModeUI: 'e5000000000000000000000000000020',
  SafeAreaHandler: 'e5000000000000000000000000000021',
} as const;

export const UNITY_STAGE3_CAMERA_CHAR_UI_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // CAMERA SYSTEM
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/Camera/LobbyCameraController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.LobbyCameraController,
    summary: 'Coordinates showcase camera presets per menu section (Home, Character Zoom, Squad, Settings) and delegates smooth interpolation.',
    content: `using System.Collections.Generic;
using Laplace.Game.Lobby.Controllers;
using UnityEngine;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Maps each LobbySection to a dedicated third-person showcase camera target
    /// and drives smooth transitions without abrupt snapping.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyCameraController : MonoBehaviour
    {
        [System.Serializable]
        public sealed class CameraPosePreset
        {
            public LobbySection section;
            public Vector3 targetOffset = new Vector3(0f, 1.25f, 0f);
            public float distance = 3.8f;
            public float pitchDegrees = 10f;
            public float yawDegrees = 12f;
            public float fieldOfView = 42f;
        }

        [SerializeField] private CharacterCamera characterCamera;
        [SerializeField] private CameraTransition cameraTransition;
        [SerializeField] private List<CameraPosePreset> sectionPresets = new List<CameraPosePreset>();

        public void FocusSection(LobbySection section, bool immediate)
        {
            CameraPosePreset preset = ResolvePreset(section);
            if (characterCamera != null)
            {
                characterCamera.ApplyPreset(preset.targetOffset, preset.distance, preset.pitchDegrees, preset.yawDegrees, immediate);
            }

            if (cameraTransition != null)
            {
                cameraTransition.SetTargetFov(preset.fieldOfView, immediate);
            }
        }

        private CameraPosePreset ResolvePreset(LobbySection section)
        {
            for (int i = 0; i < sectionPresets.Count; i++)
            {
                if (sectionPresets[i].section == section)
                {
                    return sectionPresets[i];
                }
            }

            return section switch
            {
                LobbySection.Character => new CameraPosePreset
                {
                    section = LobbySection.Character,
                    targetOffset = new Vector3(0f, 1.32f, 0f),
                    distance = 2.65f,
                    pitchDegrees = 6f,
                    yawDegrees = 0f,
                    fieldOfView = 36f
                },
                LobbySection.Party => new CameraPosePreset
                {
                    section = LobbySection.Party,
                    targetOffset = new Vector3(0.25f, 1.2f, 0f),
                    distance = 5.1f,
                    pitchDegrees = 12f,
                    yawDegrees = -8f,
                    fieldOfView = 46f
                },
                LobbySection.PlayModeSelect => new CameraPosePreset
                {
                    section = LobbySection.PlayModeSelect,
                    targetOffset = new Vector3(-0.35f, 1.25f, 0f),
                    distance = 3.4f,
                    pitchDegrees = 5f,
                    yawDegrees = 22f,
                    fieldOfView = 39f
                },
                _ => new CameraPosePreset
                {
                    section = section,
                    targetOffset = new Vector3(0.2f, 1.25f, 0f),
                    distance = 3.9f,
                    pitchDegrees = 9f,
                    yawDegrees = 10f,
                    fieldOfView = 42f
                }
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Camera/CharacterCamera.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterCamera,
    summary: 'Third-person lobby showcase camera with smooth exponential damping, zoom, orbit limits, and SphereCast anti-clipping environment collision.',
    content: `using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Third-person character showcase camera with exponential damping, zoom,
    /// and SphereCast collision prevention so the camera never clips into lobby geometry.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterCamera : MonoBehaviour
    {
        [Header("Target & Collision")]
        [SerializeField] private Transform focusAnchor;
        [SerializeField] private LayerMask environmentCollisionMask = 1;
        [SerializeField, Range(0.1f, 0.5f)] private float collisionProbeRadius = 0.22f;
        [SerializeField] private float minimumHeightAboveFloor = 0.45f;

        [Header("Zoom & Pitch Limits")]
        [SerializeField] private float minZoomDistance = 2.0f;
        [SerializeField] private float maxZoomDistance = 6.2f;
        [SerializeField] private float minPitchDegrees = -4f;
        [SerializeField] private float maxPitchDegrees = 28f;

        [Header("Damping & Sensitivity")]
        [SerializeField] private float positionDamping = 9f;
        [SerializeField] private float sensitivityMultiplier = 1.0f;
        [SerializeField] private float subtleCinematicDriftAmplitude = 0.045f;

        private Vector3 _targetOffset = new Vector3(0f, 1.25f, 0f);
        private float _desiredDistance = 3.9f;
        private float _currentDistance = 3.9f;
        private float _desiredYaw = 10f;
        private float _currentYaw = 10f;
        private float _desiredPitch = 9f;
        private float _currentPitch = 9f;

        private void LateUpdate()
        {
            HandleZoomInput();
            UpdateCameraTransform(Time.deltaTime);
        }

        public void SetSensitivity(float sensitivity)
        {
            sensitivityMultiplier = Mathf.Clamp(sensitivity, 0.25f, 3f);
        }

        public void AdjustZoom(float delta)
        {
            _desiredDistance = Mathf.Clamp(_desiredDistance - delta * sensitivityMultiplier, minZoomDistance, maxZoomDistance);
        }

        public void ApplyPreset(Vector3 offset, float distance, float pitchDeg, float yawDeg, bool immediate)
        {
            _targetOffset = offset;
            _desiredDistance = Mathf.Clamp(distance, minZoomDistance, maxZoomDistance);
            _desiredPitch = Mathf.Clamp(pitchDeg, minPitchDegrees, maxPitchDegrees);
            _desiredYaw = yawDeg;

            if (immediate)
            {
                _currentDistance = _desiredDistance;
                _currentPitch = _desiredPitch;
                _currentYaw = _desiredYaw;
                UpdateCameraTransform(1f);
            }
        }

        private void HandleZoomInput()
        {
            if (Mouse.current != null)
            {
                float scroll = Mouse.current.scroll.ReadValue().y;
                if (Mathf.Abs(scroll) > 0.01f)
                {
                    AdjustZoom(scroll * 0.004f);
                }
            }
        }

        private void UpdateCameraTransform(float dt)
        {
            float dampAlpha = 1f - Mathf.Exp(-positionDamping * Mathf.Max(0.001f, dt));
            _currentDistance = Mathf.Lerp(_currentDistance, _desiredDistance, dampAlpha);
            _currentYaw = Mathf.Lerp(_currentYaw, _desiredYaw, dampAlpha);
            _currentPitch = Mathf.Lerp(_currentPitch, _desiredPitch, dampAlpha);

            Vector3 anchor = (focusAnchor != null ? focusAnchor.position : Vector3.zero) + _targetOffset;
            float cinematicBob = Mathf.Sin(Time.time * 0.7f) * subtleCinematicDriftAmplitude;
            anchor.y += cinematicBob;

            Quaternion orbitRot = Quaternion.Euler(_currentPitch, _currentYaw, 0f);
            Vector3 desiredCamPos = anchor - (orbitRot * Vector3.forward) * _currentDistance;

            // Environment anti-clipping pull-in via SphereCast
            Vector3 toCamera = desiredCamPos - anchor;
            float rayLen = toCamera.magnitude;
            if (rayLen > 0.05f && Physics.SphereCast(anchor, collisionProbeRadius, toCamera.normalized, out RaycastHit hit, rayLen, environmentCollisionMask))
            {
                desiredCamPos = anchor + toCamera.normalized * Mathf.Max(minZoomDistance * 0.65f, hit.distance - collisionProbeRadius);
            }

            if (desiredCamPos.y < minimumHeightAboveFloor)
            {
                desiredCamPos.y = minimumHeightAboveFloor;
            }

            transform.position = desiredCamPos;
            transform.LookAt(anchor);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Camera/CameraTransition.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.CameraTransition,
    summary: 'Handles cinematic FOV transitions and subtle camera breathing sway on the Lobby Main Camera.',
    content: `using UnityEngine;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Smoothly interpolates Camera FOV across lobby screen presets.
    /// </summary>
    [RequireComponent(typeof(UnityEngine.Camera))]
    [DisallowMultipleComponent]
    public sealed class CameraTransition : MonoBehaviour
    {
        [SerializeField, Range(2f, 16f)] private float fovDamping = 8f;

        private UnityEngine.Camera _camera;
        private float _targetFov = 42f;

        private void Awake()
        {
            _camera = GetComponent<UnityEngine.Camera>();
            if (_camera != null)
            {
                _targetFov = _camera.fieldOfView;
            }
        }

        private void Update()
        {
            if (_camera == null) return;
            float alpha = 1f - Mathf.Exp(-fovDamping * Time.deltaTime);
            _camera.fieldOfView = Mathf.Lerp(_camera.fieldOfView, _targetFov, alpha);
        }

        public void SetTargetFov(float fovDegrees, bool immediate)
        {
            _targetFov = Mathf.Clamp(fovDegrees, 25f, 70f);
            if (immediate && _camera != null)
            {
                _camera.fieldOfView = _targetFov;
            }
        }
    }
}
`,
  },

  // =========================================================================
  // CHARACTERS
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/Characters/CharacterCatalogData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterCatalogData,
    summary: 'ScriptableObject holding replaceable 3D character showcase prefabs, roles, bios, and weapon idle flags.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.Characters
{
    [CreateAssetMenu(fileName = "CharacterCatalogData", menuName = "Laplace/Lobby/Character Catalog Data")]
    public sealed class CharacterCatalogData : ScriptableObject
    {
        [Serializable]
        public sealed class CharacterEntry
        {
            public string characterId = "vanguard_01";
            public string displayName = "Vanguard-01";
            public string roleTitle = "Assault Recon";
            [TextArea(2, 4)]
            public string biography = "Modular tactical operator configured for urban drop zones.";
            public GameObject previewPrefab;
            public bool supportsWeaponIdle = true;
            public string signatureWeaponName = "LX-47 Carbine";
        }

        public List<CharacterEntry> characters = new List<CharacterEntry>();

        public CharacterEntry FindById(string id)
        {
            if (string.IsNullOrEmpty(id)) return null;
            for (int i = 0; i < characters.Count; i++)
            {
                if (characters[i].characterId == id)
                {
                    return characters[i];
                }
            }
            return null;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/Characters/CharacterPreviewController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterPreviewController,
    summary: 'Drives 3D character Animator idle/breathing/head/weapon-holding states and smooth touch/mouse drag rotation with inertia.',
    content: `using UnityEngine;
using UnityEngine.InputSystem;

namespace Laplace.Game.Lobby.Characters
{
    /// <summary>
    /// Controls 3D preview character turntable rotation and Animator Idle states
    /// (breathing, subtle body motion, head scan, weapon-holding idle, smooth transitions).
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterPreviewController : MonoBehaviour
    {
        [Header("Animator & Weapon Rig")]
        [SerializeField] private Animator characterAnimator;
        [SerializeField] private GameObject previewWeaponObject;

        [Header("Turntable Rotation")]
        [SerializeField] private float dragRotationSpeed = 0.38f;
        [SerializeField] private float rotationInertiaDamping = 7.5f;

        private static readonly int HasWeaponHash = Animator.StringToHash("HasWeapon");
        private static readonly int ShowcaseTriggerHash = Animator.StringToHash("ShowcaseIntro");

        private float _angularVelocity;
        private bool _rotationInputEnabled = true;
        private bool _isDragging;
        private bool _resettingToDefault;
        private Quaternion _initialLocalRotation;

        private void Awake()
        {
            if (characterAnimator == null)
            {
                characterAnimator = GetComponentInChildren<Animator>();
            }
            _initialLocalRotation = transform.localRotation;
        }

        private void Update()
        {
            HandleDragInput();
            ApplySmoothRotation(Time.deltaTime);
        }

        public void SetRotationInputEnabled(bool enabled)
        {
            _rotationInputEnabled = enabled;
            if (!enabled)
            {
                _isDragging = false;
                _angularVelocity = 0f;
            }
        }

        public void SetWeaponHoldingIdle(bool hasWeapon)
        {
            if (previewWeaponObject != null)
            {
                previewWeaponObject.SetActive(hasWeapon);
            }

            if (characterAnimator != null)
            {
                characterAnimator.SetBool(HasWeaponHash, hasWeapon);
                characterAnimator.CrossFadeInFixedTime(hasWeapon ? "WeaponHoldingIdle" : "BreathingIdle", 0.2f);
            }
        }

        public void PlayPreviewEntryTransition(bool hasWeapon)
        {
            SetWeaponHoldingIdle(hasWeapon);
            if (characterAnimator != null)
            {
                characterAnimator.SetTrigger(ShowcaseTriggerHash);
            }
        }

        public void ResetRotationSmoothly()
        {
            _angularVelocity = 0f;
            _resettingToDefault = true;
        }

        private void HandleDragInput()
        {
            if (!_rotationInputEnabled) return;

            if (Touchscreen.current != null && Touchscreen.current.primaryTouch.press.isPressed)
            {
                Vector2 delta = Touchscreen.current.primaryTouch.delta.ReadValue();
                _angularVelocity = -delta.x * dragRotationSpeed;
                _resettingToDefault = false;
                return;
            }

            if (Mouse.current != null)
            {
                if (Mouse.current.leftButton.wasPressedThisFrame) _isDragging = true;
                if (Mouse.current.leftButton.wasReleasedThisFrame) _isDragging = false;

                if (_isDragging)
                {
                    float dx = Mouse.current.delta.ReadValue().x;
                    _angularVelocity = -dx * dragRotationSpeed * 1.4f;
                    _resettingToDefault = false;
                }
            }
        }

        private void ApplySmoothRotation(float dt)
        {
            if (_resettingToDefault)
            {
                float alpha = 1f - Mathf.Exp(-rotationInertiaDamping * dt);
                transform.localRotation = Quaternion.Slerp(transform.localRotation, _initialLocalRotation, alpha);
                if (Quaternion.Angle(transform.localRotation, _initialLocalRotation) < 0.5f)
                {
                    transform.localRotation = _initialLocalRotation;
                    _resettingToDefault = false;
                }
                return;
            }

            if (Mathf.Abs(_angularVelocity) > 0.01f)
            {
                transform.Rotate(Vector3.up, _angularVelocity, Space.Self);
                _angularVelocity = Mathf.Lerp(_angularVelocity, 0f, 1f - Mathf.Exp(-rotationInertiaDamping * dt));
            }
        }
    }
}
`,
  },

  // =========================================================================
  // UI SUBSYSTEMS (PLAY, INVENTORY, SHOP, SETTINGS, FRIENDS, PARTY, SAFE AREA)
  // =========================================================================
  {
    path: 'Assets/Scripts/Lobby/UI/PlayModeUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.PlayModeUI,
    summary: 'Mode selection page opened by PLAY button with loading animation and Stage 4 matchmaking navigation handoff (no matchmaking/gameplay).',
    content: `using System.Collections;
using Laplace.Game.Lobby.Controllers;
using Laplace.Game.Lobby.Managers;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    [DisallowMultipleComponent]
    public sealed class PlayModeUI : MonoBehaviour
    {
        [SerializeField] private MainMenuManager mainMenuManager;
        [SerializeField] private LobbyNavigation navigation;
        [SerializeField] private Button soloModeButton;
        [SerializeField] private Button duoModeButton;
        [SerializeField] private Button squadModeButton;
        [SerializeField] private Button prepareStage4Button;
        [SerializeField] private Text selectedModeText;
        [SerializeField] private Text statusText;
        [SerializeField] private GameObject loadingSpinnerObject;

        private string _selectedModeId = "battle_royale_squad";
        private bool _isPreparing;

        private void Awake()
        {
            if (soloModeButton != null) soloModeButton.onClick.AddListener(() => SelectMode("battle_royale_solo", "SOLO — 1 Player"));
            if (duoModeButton != null) duoModeButton.onClick.AddListener(() => SelectMode("battle_royale_duo", "DUO — 2 Players"));
            if (squadModeButton != null) squadModeButton.onClick.AddListener(() => SelectMode("battle_royale_squad", "SQUAD — 4 Players"));
            if (prepareStage4Button != null) prepareStage4Button.onClick.AddListener(HandlePrepareNavigation);
        }

        private void SelectMode(string modeId, string displayLabel)
        {
            _selectedModeId = modeId;
            if (selectedModeText != null) selectedModeText.text = displayLabel;
        }

        private void HandlePrepareNavigation()
        {
            if (_isPreparing) return;
            StartCoroutine(PrepareRoutine());
        }

        private IEnumerator PrepareRoutine()
        {
            _isPreparing = true;
            if (loadingSpinnerObject != null) loadingSpinnerObject.SetActive(true);
            if (statusText != null) statusText.text = "Menyiapkan navigasi menuju sistem matchmaking (Tahap 4)...";

            yield return new WaitForSecondsRealtime(0.8f);

            if (loadingSpinnerObject != null) loadingSpinnerObject.SetActive(false);
            if (mainMenuManager != null) mainMenuManager.SelectModeAndPrepareMatchmakingNavigation(_selectedModeId);
            if (statusText != null) statusText.text = $"Mode '{_selectedModeId}' siap untuk integrasi matchmaking Tahap 4.";
            _isPreparing = false;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/InventoryUIManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.InventoryUIManager,
    summary: 'Backend-ready Inventory grid with categories, item selection/info, empty inventory state, and zero fake gameplay transactions.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    public enum InventoryCategory
    {
        All = 0,
        Outfits = 1,
        Weapons = 2,
        Backpacks = 3,
        Emotes = 4
    }

    [Serializable]
    public sealed class InventoryItemRecord
    {
        public string itemId;
        public string itemName;
        public InventoryCategory category;
        public string rarityLabel;
        public string description;
    }

    [DisallowMultipleComponent]
    public sealed class InventoryUIManager : MonoBehaviour
    {
        [SerializeField] private List<InventoryItemRecord> items = new List<InventoryItemRecord>();
        [SerializeField] private GameObject emptyStatePanel;
        [SerializeField] private Text detailTitleText;
        [SerializeField] private Text detailCategoryText;
        [SerializeField] private Text detailDescriptionText;

        public InventoryCategory ActiveCategory { get; private set; } = InventoryCategory.All;
        public InventoryItemRecord SelectedItem { get; private set; }

        public List<InventoryItemRecord> GetFilteredItems()
        {
            if (ActiveCategory == InventoryCategory.All) return new List<InventoryItemRecord>(items);
            return items.FindAll(i => i.category == ActiveCategory);
        }

        public void SetCategory(int categoryIndex)
        {
            ActiveCategory = Enum.IsDefined(typeof(InventoryCategory), categoryIndex)
                ? (InventoryCategory)categoryIndex
                : InventoryCategory.All;
            RefreshView();
        }

        public void SelectItem(string itemId)
        {
            SelectedItem = items.Find(i => i.itemId == itemId);
            RefreshView();
        }

        public void RefreshView()
        {
            List<InventoryItemRecord> filtered = GetFilteredItems();
            if (emptyStatePanel != null)
            {
                emptyStatePanel.SetActive(filtered.Count == 0);
            }

            if (SelectedItem != null)
            {
                if (detailTitleText != null) detailTitleText.text = SelectedItem.itemName;
                if (detailCategoryText != null) detailCategoryText.text = $"{SelectedItem.category} · {SelectedItem.rarityLabel}";
                if (detailDescriptionText != null) detailDescriptionText.text = SelectedItem.description;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/ShopUIManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.ShopUIManager,
    summary: 'Modular Shop UI showcase with categories, product preview, detail readout, and price placeholder (zero fake transactions).',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class ShopOfferRecord
    {
        public string offerId;
        public string title;
        public InventoryCategory category;
        public string pricePlaceholderLabel;
        public string description;
    }

    [DisallowMultipleComponent]
    public sealed class ShopUIManager : MonoBehaviour
    {
        [SerializeField] private List<ShopOfferRecord> showcaseOffers = new List<ShopOfferRecord>();
        [SerializeField] private Text previewTitleText;
        [SerializeField] private Text previewPricePlaceholderText;
        [SerializeField] private Text previewDescriptionText;
        [SerializeField] private Text purchaseNoticeText;
        [SerializeField] private Button purchasePreviewButton;

        public ShopOfferRecord SelectedOffer { get; private set; }

        private void Awake()
        {
            if (purchasePreviewButton != null)
            {
                purchasePreviewButton.onClick.AddListener(HandlePurchaseButtonPreview);
            }
        }

        public void SelectOffer(string offerId)
        {
            SelectedOffer = showcaseOffers.Find(o => o.offerId == offerId);
            if (SelectedOffer == null) return;

            if (previewTitleText != null) previewTitleText.text = SelectedOffer.title;
            if (previewPricePlaceholderText != null) previewPricePlaceholderText.text = SelectedOffer.pricePlaceholderLabel;
            if (previewDescriptionText != null) previewDescriptionText.text = SelectedOffer.description;
            if (purchaseNoticeText != null) purchaseNoticeText.text = string.Empty;
        }

        private void HandlePurchaseButtonPreview()
        {
            if (purchaseNoticeText != null)
            {
                purchaseNoticeText.text = "Navigasi Shop siap. Sistem transaksi pembayaran server-side belum diaktifkan pada Tahap 3.";
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/ExtendedSettingsUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.ExtendedSettingsUI,
    summary: 'Complete Settings panel (Graphics linked to Stage 1 GraphicsManager, Audio, Controls, Language, Display) with Save & Restore Default.',
    content: `using Laplace.Game.Lobby.Camera;
using Laplace.Game.Managers;
using Laplace.Game.Settings;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    /// <summary>
    /// Controls Graphics, Audio, Controls, Language, and Display preferences.
    /// Integrates directly with Stage 1 GraphicsManager and CharacterCamera sensitivity.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ExtendedSettingsUI : MonoBehaviour
    {
        private const string MasterVolKey = "Laplace_Audio_Master";
        private const string MusicVolKey = "Laplace_Audio_Music";
        private const string SfxVolKey = "Laplace_Audio_Sfx";
        private const string CamSensKey = "Laplace_Controls_CamSensitivity";
        private const string LangKey = "Laplace_System_Language";
        private const string ResScaleKey = "Laplace_Display_ResScale";

        [Header("Scene References")]
        [SerializeField] private CharacterCamera characterCamera;

        [Header("UI Controls")]
        [SerializeField] private Slider masterVolumeSlider;
        [SerializeField] private Slider musicVolumeSlider;
        [SerializeField] private Slider sfxVolumeSlider;
        [SerializeField] private Slider cameraSensitivitySlider;
        [SerializeField] private Dropdown graphicsDropdown;
        [SerializeField] private Dropdown languageDropdown;
        [SerializeField] private Dropdown resolutionDropdown;
        [SerializeField] private Button saveButton;
        [SerializeField] private Button restoreDefaultButton;

        private void Awake()
        {
            if (saveButton != null) saveButton.onClick.AddListener(SaveSettings);
            if (restoreDefaultButton != null) restoreDefaultButton.onClick.AddListener(RestoreDefaultSettings);
        }

        private void OnEnable()
        {
            LoadIntoUI();
        }

        public void LoadIntoUI()
        {
            if (masterVolumeSlider != null) masterVolumeSlider.value = PlayerPrefs.GetFloat(MasterVolKey, 0.85f);
            if (musicVolumeSlider != null) musicVolumeSlider.value = PlayerPrefs.GetFloat(MusicVolKey, 0.70f);
            if (sfxVolumeSlider != null) sfxVolumeSlider.value = PlayerPrefs.GetFloat(SfxVolKey, 0.90f);
            if (cameraSensitivitySlider != null) cameraSensitivitySlider.value = PlayerPrefs.GetFloat(CamSensKey, 1.0f);
            if (graphicsDropdown != null && GraphicsManager.HasInstance)
            {
                graphicsDropdown.value = (int)GraphicsManager.Instance.CurrentPreset;
            }
            if (languageDropdown != null) languageDropdown.value = PlayerPrefs.GetInt(LangKey, 0);
            if (resolutionDropdown != null) resolutionDropdown.value = PlayerPrefs.GetInt(ResScaleKey, 1);
        }

        public void SaveSettings()
        {
            if (graphicsDropdown != null && GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.SetQualityPresetByIndex(graphicsDropdown.value);
            }

            if (masterVolumeSlider != null)
            {
                AudioListener.volume = masterVolumeSlider.value;
                PlayerPrefs.SetFloat(MasterVolKey, masterVolumeSlider.value);
            }

            if (musicVolumeSlider != null) PlayerPrefs.SetFloat(MusicVolKey, musicVolumeSlider.value);
            if (sfxVolumeSlider != null) PlayerPrefs.SetFloat(SfxVolKey, sfxVolumeSlider.value);

            if (cameraSensitivitySlider != null)
            {
                PlayerPrefs.SetFloat(CamSensKey, cameraSensitivitySlider.value);
                if (characterCamera != null) characterCamera.SetSensitivity(cameraSensitivitySlider.value);
            }

            if (languageDropdown != null) PlayerPrefs.SetInt(LangKey, languageDropdown.value);
            if (resolutionDropdown != null) PlayerPrefs.SetInt(ResScaleKey, resolutionDropdown.value);

            PlayerPrefs.Save();
        }

        public void RestoreDefaultSettings()
        {
            if (GraphicsManager.HasInstance)
            {
                GraphicsManager.Instance.SetQualityPreset(QualityPreset.Medium);
            }

            PlayerPrefs.SetFloat(MasterVolKey, 0.85f);
            PlayerPrefs.SetFloat(MusicVolKey, 0.70f);
            PlayerPrefs.SetFloat(SfxVolKey, 0.90f);
            PlayerPrefs.SetFloat(CamSensKey, 1.0f);
            PlayerPrefs.SetInt(LangKey, 0);
            PlayerPrefs.SetInt(ResScaleKey, 1);
            PlayerPrefs.Save();

            LoadIntoUI();
            if (characterCamera != null) characterCamera.SetSensitivity(1.0f);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/FriendsUIManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.FriendsUIManager,
    summary: 'Modular Friends list data model + Search Player UI (ready for Stage 2 Firebase playerIds lookup), Add/Remove Friend, and Profile Preview.',
    content: `using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Laplace.Game.Database;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class FriendRecord
    {
        public string uid;
        public string playerId;
        public string nickname;
        public string avatarPresetId;
        public int accountLevel;
        public bool isOnline;
    }

    /// <summary>
    /// Manages Friends UI list, online/offline filtering, player search, add/remove actions,
    /// and Stage 2 Firebase Firestore /playerIds/{playerId} integration structure.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FriendsUIManager : MonoBehaviour
    {
        [SerializeField] private InputField searchInputField;
        [SerializeField] private Button searchButton;
        [SerializeField] private Text previewNicknameText;
        [SerializeField] private Text previewPlayerIdText;
        [SerializeField] private Text previewStatusText;

        private readonly List<FriendRecord> _friends = new List<FriendRecord>();
        public IReadOnlyList<FriendRecord> Friends => _friends;
        public FriendRecord PreviewedFriend { get; private set; }

        private void Awake()
        {
            if (searchButton != null)
            {
                searchButton.onClick.AddListener(() => _ = SearchPlayerByIdAsync(searchInputField != null ? searchInputField.text : string.Empty));
            }
        }

        public async Task<FriendRecord> SearchPlayerByIdAsync(string playerId)
        {
            string trimmed = (playerId ?? string.Empty).Trim();
            if (trimmed.Length != 10)
            {
                if (previewStatusText != null) previewStatusText.text = "Masukkan Player ID 10 digit untuk mencari.";
                return null;
            }

            if (FirebaseManager.HasInstance && FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Firestore != null)
            {
                var docSnap = await FirebaseManager.Instance.Firestore.Collection("playerIds").Document(trimmed).GetSnapshotAsync();
                if (!docSnap.Exists)
                {
                    if (previewStatusText != null) previewStatusText.text = "Player ID tidak ditemukan.";
                    return null;
                }

                string foundUid = docSnap.TryGetValue("uid", out string u) ? u : string.Empty;
                var found = new FriendRecord
                {
                    uid = foundUid,
                    playerId = trimmed,
                    nickname = $"Player_{trimmed.Substring(6)}",
                    avatarPresetId = "preset_sentinel",
                    accountLevel = 1,
                    isOnline = false
                };
                PreviewFriend(found);
                return found;
            }

            if (previewStatusText != null) previewStatusText.text = "Firebase belum aktif pada sesi Editor ini.";
            return null;
        }

        public bool AddFriend(FriendRecord record)
        {
            if (record == null || _friends.Exists(f => f.playerId == record.playerId))
            {
                return false;
            }
            _friends.Add(record);
            return true;
        }

        public bool RemoveFriend(string playerId)
        {
            int removed = _friends.RemoveAll(f => f.playerId == playerId);
            if (PreviewedFriend != null && PreviewedFriend.playerId == playerId)
            {
                PreviewedFriend = null;
            }
            return removed > 0;
        }

        public void PreviewFriend(FriendRecord friend)
        {
            PreviewedFriend = friend;
            if (friend == null) return;

            if (previewNicknameText != null) previewNicknameText.text = friend.nickname;
            if (previewPlayerIdText != null) previewPlayerIdText.text = $"ID: {friend.playerId}";
            if (previewStatusText != null) previewStatusText.text = friend.isOnline ? "Online" : "Offline";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/PartyUIManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.PartyUIManager,
    summary: 'Modular Squad Party UI supporting Leader + 3 slots, Invite Friend, Leave Party, Leader-only Kick, and empty slots without fake networking.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class PartyMemberSlot
    {
        public int slotIndex;
        public bool isOccupied;
        public bool isLeader;
        public string playerId;
        public string nickname;
        public string avatarPresetId;
        public bool isReady;
    }

    /// <summary>
    /// Manages up to 4 Battle Royale Squad Party slots locally in UI structure,
    /// ready to bind to Photon/Relay/Firebase Realtime backend in Stage 4.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class PartyUIManager : MonoBehaviour
    {
        public const int MaxPartySlots = 4;

        public event Action OnPartyChanged;
        private readonly List<PartyMemberSlot> _slots = new List<PartyMemberSlot>(MaxPartySlots);
        public IReadOnlyList<PartyMemberSlot> Slots => _slots;

        public string LocalPlayerId { get; private set; }
        public bool IsLocalPlayerLeader => _slots.Count > 0 && _slots[0].isOccupied && _slots[0].playerId == LocalPlayerId && _slots[0].isLeader;

        private void Awake()
        {
            InitializeSoloLeaderParty("1000000001", "Player", "preset_sentinel");
        }

        public void InitializeSoloLeaderParty(string leaderPlayerId, string leaderNickname, string avatarPresetId)
        {
            LocalPlayerId = leaderPlayerId;
            _slots.Clear();

            _slots.Add(new PartyMemberSlot
            {
                slotIndex = 0,
                isOccupied = true,
                isLeader = true,
                playerId = leaderPlayerId,
                nickname = leaderNickname,
                avatarPresetId = avatarPresetId,
                isReady = true
            });

            for (int i = 1; i < MaxPartySlots; i++)
            {
                _slots.Add(new PartyMemberSlot { slotIndex = i, isOccupied = false });
            }

            OnPartyChanged?.Invoke();
        }

        public bool InviteFriendToNextEmptySlot(FriendRecord friend)
        {
            if (friend == null || _slots.Exists(s => s.isOccupied && s.playerId == friend.playerId))
            {
                return false;
            }

            for (int i = 1; i < _slots.Count; i++)
            {
                if (!_slots[i].isOccupied)
                {
                    _slots[i].isOccupied = true;
                    _slots[i].isLeader = false;
                    _slots[i].playerId = friend.playerId;
                    _slots[i].nickname = friend.nickname;
                    _slots[i].avatarPresetId = friend.avatarPresetId;
                    _slots[i].isReady = false;
                    OnPartyChanged?.Invoke();
                    return true;
                }
            }

            return false;
        }

        public bool KickMember(int slotIndex)
        {
            if (!IsLocalPlayerLeader || slotIndex <= 0 || slotIndex >= _slots.Count || !_slots[slotIndex].isOccupied)
            {
                return false;
            }

            _slots[slotIndex] = new PartyMemberSlot { slotIndex = slotIndex, isOccupied = false };
            OnPartyChanged?.Invoke();
            return true;
        }

        public void LeaveParty()
        {
            string nick = _slots.Count > 0 ? _slots[0].nickname : "Player";
            string preset = _slots.Count > 0 ? _slots[0].avatarPresetId : "preset_sentinel";
            InitializeSoloLeaderParty(LocalPlayerId, nick, preset);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Lobby/UI/SafeAreaHandler.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE3_CAMERA_CHAR_UI_GUIDS.SafeAreaHandler,
    summary: 'Adapts Canvas RectTransform anchors to Android Landscape notches, rounded corners, and cutouts.',
    content: `using UnityEngine;

namespace Laplace.Game.Lobby.UI
{
    /// <summary>
    /// Applies Screen.safeArea bounds to the attached RectTransform for Android Landscape notches.
    /// </summary>
    [RequireComponent(typeof(RectTransform))]
    [DisallowMultipleComponent]
    public sealed class SafeAreaHandler : MonoBehaviour
    {
        private RectTransform _rectTransform;
        private Rect _lastSafeArea = Rect.zero;
        private Vector2Int _lastScreenSize = Vector2Int.zero;

        private void Awake()
        {
            _rectTransform = GetComponent<RectTransform>();
            ApplySafeArea();
        }

        private void Update()
        {
            if (_lastSafeArea != Screen.safeArea || _lastScreenSize.x != Screen.width || _lastScreenSize.y != Screen.height)
            {
                ApplySafeArea();
            }
        }

        private void ApplySafeArea()
        {
            if (_rectTransform == null || Screen.width <= 0 || Screen.height <= 0)
            {
                return;
            }

            Rect safeArea = Screen.safeArea;
            _lastSafeArea = safeArea;
            _lastScreenSize = new Vector2Int(Screen.width, Screen.height);

            Vector2 anchorMin = safeArea.position;
            Vector2 anchorMax = safeArea.position + safeArea.size;
            anchorMin.x /= Screen.width;
            anchorMin.y /= Screen.height;
            anchorMax.x /= Screen.width;
            anchorMax.y /= Screen.height;

            _rectTransform.anchorMin = anchorMin;
            _rectTransform.anchorMax = anchorMax;
        }
    }
}
`,
  },
];
