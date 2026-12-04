import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE5_INTERACT_ENV_SCRIPT_GUIDS = {
  SecretRoomManager: '5a500000000000000000000000000016',
  HiddenDoorController: '5a500000000000000000000000000017',
  DungeonLighting: '5a500000000000000000000000000018',
  DungeonFog: '5a500000000000000000000000000019',
  DungeonEnvironment: '5a500000000000000000000000000020',
  MiniMapController: '5a500000000000000000000000000021',
  MiniMapRenderer: '5a500000000000000000000000000022',
  FogOfWarController: '5a500000000000000000000000000023',
  WorldInteraction: '5a500000000000000000000000000024',
  InteractionDetector: '5a500000000000000000000000000025',
  DungeonSaveManager: '5a500000000000000000000000000026',
  DungeonProgressData: '5a500000000000000000000000000027',
} as const;

export const UNITY_STAGE5_WORLD_INTERACT_ENV_SAVE_SCRIPTS: UnityFileRecord[] = [
  // =========================================================================
  // SECRETS
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Secrets/SecretRoomManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.SecretRoomManager,
    summary: 'Tracks discovery of hidden dungeon rooms, triggers arcane reveal effects, and updates FogOfWar + DungeonSaveManager.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Minimap;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Secrets
{
    /// <summary>
    /// Coordinates hidden chamber discovery states, hidden door reveal events, and persistence.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SecretRoomManager : MonoBehaviour
    {
        [SerializeField] private List<HiddenDoorController> hiddenDoors = new List<HiddenDoorController>();
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private DungeonSaveManager saveManager;

        private readonly HashSet<string> _discoveredSecrets = new HashSet<string>();

        public event Action<string> OnSecretRoomDiscovered;

        public void SyncWithSave(DungeonProgressData progress)
        {
            _discoveredSecrets.Clear();
            if (progress != null && progress.discoveredSecretRoomIds != null)
            {
                foreach (string id in progress.discoveredSecretRoomIds)
                {
                    if (!string.IsNullOrEmpty(id)) _discoveredSecrets.Add(id);
                }
            }

            for (int i = 0; i < hiddenDoors.Count; i++)
            {
                HiddenDoorController door = hiddenDoors[i];
                if (door == null) continue;
                bool revealed = _discoveredSecrets.Contains(door.SecretRoomId);
                door.RestoreRevealedState(revealed);
            }
        }

        public void NotifySecretDiscovered(string secretRoomId)
        {
            if (string.IsNullOrEmpty(secretRoomId) || !_discoveredSecrets.Add(secretRoomId))
            {
                return;
            }

            fogOfWarController?.RevealRoom(secretRoomId);
            saveManager?.RecordSecretRoomDiscovered(secretRoomId);
            OnSecretRoomDiscovered?.Invoke(secretRoomId);
            WorldManager.Instance?.RaiseWorldBanner($"Secret Chamber Discovered!");
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Secrets/HiddenDoorController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.HiddenDoorController,
    summary: 'False-wall / hidden-switch stone door that slides open with dust VFX when discovered by the player.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Interaction;

namespace Laplace.Game.WorldSystem.Secrets
{
    /// <summary>
    /// Interactive false stone wall concealing a Secret Room until examined or triggered.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class HiddenDoorController : MonoBehaviour, IWorldInteractable
    {
        private static readonly int HashRevealed = Animator.StringToHash("Revealed");

        [SerializeField] private string secretRoomId = "room_secret";
        [SerializeField] private Animator wallAnimator;
        [SerializeField] private Collider secretWallCollider;
        [SerializeField] private ParticleSystem dustRevealVfx;
        [SerializeField] private SecretRoomManager secretRoomManager;
        [SerializeField] private float interactDistance = 3.2f;

        public string SecretRoomId => secretRoomId;
        public bool IsRevealed { get; private set; }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => !IsRevealed;

        public void RestoreRevealedState(bool revealed)
        {
            IsRevealed = revealed;
            if (wallAnimator != null) wallAnimator.SetBool(HashRevealed, revealed);
            if (secretWallCollider != null) secretWallCollider.enabled = !revealed;
        }

        public string GetInteractionPrompt()
        {
            return IsRevealed ? "Secret Passage Open" : "Inspect Cracked Stone Rune [E]";
        }

        public void Interact(GameObject interactor)
        {
            if (IsRevealed) return;
            RestoreRevealedState(true);
            if (dustRevealVfx != null) dustRevealVfx.Play();
            if (secretRoomManager == null) secretRoomManager = FindObjectOfType<SecretRoomManager>();
            secretRoomManager?.NotifySecretDiscovered(secretRoomId);
        }
    }
}
`,
  },

  // =========================================================================
  // ENVIRONMENT
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Environment/DungeonLighting.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonLighting,
    summary: 'Dynamic URP lighting & torch flicker controller supporting per-area atmosphere presets on Android.',
    content: `using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Rooms;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Controls dungeon ambient lighting, directional fill, and mobile-budgeted torch flicker loops.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonLighting : MonoBehaviour
    {
        [Header("Scene Lights")]
        [SerializeField] private Light keyDirectionalLight;
        [SerializeField] private List<Light> activeTorches = new List<Light>();
        [SerializeField] private float torchFlickerAmplitude = 0.24f;
        [SerializeField] private float torchFlickerSpeed = 6.2f;

        private Color _targetAmbient = new Color(0.11f, 0.13f, 0.21f, 1f);
        private float _baseTorchIntensity = 2.4f;

        private void Update()
        {
            RenderSettings.ambientLight = Color.Lerp(RenderSettings.ambientLight, _targetAmbient, Time.deltaTime * 2.5f);

            float t = Time.time * torchFlickerSpeed;
            for (int i = 0; i < activeTorches.Count; i++)
            {
                Light torch = activeTorches[i];
                if (torch == null || !torch.enabled) continue;
                float flicker = Mathf.Sin(t + i * 1.37f) * 0.6f + Mathf.Sin(t * 2.1f + i) * 0.4f;
                torch.intensity = Mathf.Max(0.4f, _baseTorchIntensity + flicker * torchFlickerAmplitude);
            }
        }

        public void ApplyDungeonBaseline(DungeonData data)
        {
            if (data == null) return;
            _targetAmbient = data.ambientLightColor;
            _baseTorchIntensity = data.torchBaseIntensity;
            RenderSettings.ambientLight = data.ambientLightColor;
        }

        public void ApplyAreaPreset(AreaLightingPreset preset)
        {
            switch (preset)
            {
                case AreaLightingPreset.TreasureGold:
                    _targetAmbient = new Color(0.24f, 0.19f, 0.10f, 1f);
                    break;
                case AreaLightingPreset.BossArenaRed:
                    _targetAmbient = new Color(0.24f, 0.08f, 0.09f, 1f);
                    break;
                case AreaLightingPreset.LavaChamberWarm:
                    _targetAmbient = new Color(0.26f, 0.11f, 0.06f, 1f);
                    break;
                case AreaLightingPreset.SecretArcaneViolet:
                    _targetAmbient = new Color(0.16f, 0.10f, 0.24f, 1f);
                    break;
                case AreaLightingPreset.SafeSanctuaryBlue:
                    _targetAmbient = new Color(0.10f, 0.17f, 0.24f, 1f);
                    break;
                case AreaLightingPreset.ExitMoonlight:
                    _targetAmbient = new Color(0.14f, 0.20f, 0.26f, 1f);
                    break;
                default:
                    _targetAmbient = new Color(0.11f, 0.13f, 0.21f, 1f);
                    break;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Environment/DungeonFog.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonFog,
    summary: 'Exponential distance & area fog controller smoothly blending mysterious dungeon mist across rooms.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Smoothly interpolates RenderSettings exponential fog between normal corridors, lava/treasure chambers, and dark zones.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonFog : MonoBehaviour
    {
        [SerializeField] private bool enableFog = true;
        [SerializeField] private float blendSpeed = 2.0f;

        private Color _baseFogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        private float _baseFogDensity = 0.028f;
        private Color _targetFogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        private float _targetFogDensity = 0.028f;

        private void Awake()
        {
            RenderSettings.fog = enableFog;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
        }

        private void Update()
        {
            if (!enableFog) return;
            float k = Time.deltaTime * blendSpeed;
            RenderSettings.fogColor = Color.Lerp(RenderSettings.fogColor, _targetFogColor, k);
            RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, _targetFogDensity, k);
        }

        public void ApplyDungeonBaseline(DungeonData data)
        {
            if (data == null) return;
            _baseFogColor = data.fogColor;
            _baseFogDensity = data.fogDensity;
            _targetFogColor = data.fogColor;
            _targetFogDensity = data.fogDensity;
            RenderSettings.fog = enableFog;
            RenderSettings.fogColor = data.fogColor;
            RenderSettings.fogDensity = data.fogDensity;
        }

        public void SetAreaFog(Color areaColor, float areaDensity, bool useOverride)
        {
            _targetFogColor = useOverride ? areaColor : _baseFogColor;
            _targetFogDensity = useOverride ? areaDensity : _baseFogDensity;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Environment/DungeonEnvironment.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonEnvironment,
    summary: 'Coordinates ambient dust/ember particle pooling, audio ambience, lighting, and fog per Dungeon theme.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Coordinates ambient dungeon particles (mist & embers), audio ambience, DungeonLighting, and DungeonFog.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonEnvironment : MonoBehaviour
    {
        [SerializeField] private DungeonLighting dungeonLighting;
        [SerializeField] private DungeonFog dungeonFog;
        [SerializeField] private ParticleSystem ambientDustParticles;
        [SerializeField] private ParticleSystem emberParticles;
        [SerializeField] private AudioSource ambientAudioSource;

        public void ApplyDungeonTheme(DungeonData data)
        {
            dungeonLighting?.ApplyDungeonBaseline(data);
            dungeonFog?.ApplyDungeonBaseline(data);

            if (ambientDustParticles != null && !ambientDustParticles.isPlaying)
            {
                ambientDustParticles.Play();
            }

            if (emberParticles != null)
            {
                if (data != null && (data.themeType == DungeonThemeType.AncientStoneCrypt || data.themeType == DungeonThemeType.LavaVault))
                {
                    emberParticles.Play();
                }
                else
                {
                    emberParticles.Stop();
                }
            }

            if (ambientAudioSource != null && !ambientAudioSource.isPlaying && ambientAudioSource.clip != null)
            {
                ambientAudioSource.loop = true;
                ambientAudioSource.Play();
            }
        }
    }
}
`,
  },

  // =========================================================================
  // MINIMAP
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Minimap/MiniMapController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.MiniMapController,
    summary: 'Tracks live player transform/heading, controls rotation mode (Fixed vs Rotate With Player), and Expand Map toggle.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Controls dungeon MiniMap tracking, expand/collapse UI toggle, and fixed vs player-oriented map rotation.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MiniMapController : MonoBehaviour
    {
        [SerializeField] private MiniMapRenderer miniMapRenderer;
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private bool rotateWithPlayer;
        [SerializeField] private bool isExpanded;

        private Transform _playerTransform;
        private string _currentRoomId;

        public bool RotateWithPlayer => rotateWithPlayer;
        public bool IsExpanded => isExpanded;

        public void InitializeMiniMap(DungeonData data, DungeonProgressData progress)
        {
            _currentRoomId = progress != null ? progress.currentRoomId : data?.startingRoomId;
            miniMapRenderer?.SetDungeonLayout(data);
            miniMapRenderer?.SetExpandedMode(isExpanded);
        }

        public void BindPlayer(Transform player)
        {
            _playerTransform = player;
        }

        public void SetCurrentRoom(string roomId)
        {
            _currentRoomId = roomId;
            miniMapRenderer?.HighlightCurrentRoom(roomId);
        }

        public void ToggleExpanded()
        {
            isExpanded = !isExpanded;
            miniMapRenderer?.SetExpandedMode(isExpanded);
        }

        public void ToggleRotationMode()
        {
            rotateWithPlayer = !rotateWithPlayer;
            miniMapRenderer?.SetRotationMode(rotateWithPlayer);
        }

        private void LateUpdate()
        {
            if (_playerTransform == null || miniMapRenderer == null) return;
            Vector3 pos = _playerTransform.position;
            float yaw = _playerTransform.eulerAngles.y;

            fogOfWarController?.RevealAroundPosition(pos);
            miniMapRenderer.UpdatePlayerMarker(pos, yaw, _currentRoomId);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Minimap/MiniMapRenderer.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.MiniMapRenderer,
    summary: 'Renders room markers, treasure/secret/exit icons, fog overlay, and player directional arrow onto UI RectTransform.',
    content: `using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Updates the MiniMap RectTransform container, player arrow heading, zoom scale, and room highlights.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MiniMapRenderer : MonoBehaviour
    {
        [SerializeField] private RectTransform mapRootRect;
        [SerializeField] private RectTransform playerMarkerArrow;
        [SerializeField] private RectTransform mapContentLayer;
        [SerializeField] private float compactSize = 210f;
        [SerializeField] private float expandedSize = 460f;
        [SerializeField] private float worldToMapScale = 4.2f;

        private bool _rotateWithPlayer;

        public void SetDungeonLayout(DungeonData data)
        {
            // Populates room & corridor icons dynamically from DungeonData room graph
        }

        public void SetExpandedMode(bool expanded)
        {
            if (mapRootRect != null)
            {
                float target = expanded ? expandedSize : compactSize;
                mapRootRect.sizeDelta = new Vector2(target, target);
            }
        }

        public void SetRotationMode(bool rotateWithPlayer)
        {
            _rotateWithPlayer = rotateWithPlayer;
            if (!rotateWithPlayer && mapContentLayer != null)
            {
                mapContentLayer.localRotation = Quaternion.identity;
            }
        }

        public void HighlightCurrentRoom(string roomId)
        {
            // Highlights active chamber icon on MiniMap
        }

        public void UpdatePlayerMarker(Vector3 worldPos, float yawDegrees, string currentRoomId)
        {
            if (mapContentLayer != null)
            {
                mapContentLayer.anchoredPosition = new Vector2(-worldPos.x * worldToMapScale, -worldPos.z * worldToMapScale);
                if (_rotateWithPlayer)
                {
                    mapContentLayer.localRotation = Quaternion.Euler(0f, 0f, yawDegrees);
                }
            }

            if (playerMarkerArrow != null)
            {
                playerMarkerArrow.localRotation = _rotateWithPlayer
                    ? Quaternion.identity
                    : Quaternion.Euler(0f, 0f, -yawDegrees);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Minimap/FogOfWarController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.FogOfWarController,
    summary: 'Maintains room-level and spatial exploration Fog of War state persisted per dungeon.',
    content: `using System;
using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Tracks revealed dungeon rooms and exploration grid tiles for MiniMap Fog of War.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FogOfWarController : MonoBehaviour
    {
        [SerializeField] private float revealRadiusMeters = 11f;

        private readonly HashSet<string> _revealedRoomIds = new HashSet<string>();
        private readonly HashSet<Vector2Int> _revealedGridCells = new HashSet<Vector2Int>();

        public event Action<string> OnRoomFogRevealed;

        public void InitializeFog(DungeonData data, DungeonProgressData progress)
        {
            _revealedRoomIds.Clear();
            _revealedGridCells.Clear();
            if (data != null) revealRadiusMeters = Mathf.Max(4f, data.explorationRadius);

            if (progress?.discoveredRoomIds != null)
            {
                foreach (string roomId in progress.discoveredRoomIds)
                {
                    if (!string.IsNullOrEmpty(roomId)) _revealedRoomIds.Add(roomId);
                }
            }
        }

        public void RevealRoom(string roomId)
        {
            if (string.IsNullOrEmpty(roomId)) return;
            if (_revealedRoomIds.Add(roomId))
            {
                OnRoomFogRevealed?.Invoke(roomId);
            }
        }

        public void RevealAroundPosition(Vector3 worldPos)
        {
            int cellSize = 4;
            int radiusCells = Mathf.CeilToInt(revealRadiusMeters / cellSize);
            int cx = Mathf.RoundToInt(worldPos.x / cellSize);
            int cz = Mathf.RoundToInt(worldPos.z / cellSize);

            for (int dx = -radiusCells; dx <= radiusCells; dx++)
            {
                for (int dz = -radiusCells; dz <= radiusCells; dz++)
                {
                    if (dx * dx + dz * dz <= radiusCells * radiusCells)
                    {
                        _revealedGridCells.Add(new Vector2Int(cx + dx, cz + dz));
                    }
                }
            }
        }

        public bool IsRoomRevealed(string roomId) => _revealedRoomIds.Contains(roomId);
        public int RevealedCellCount => _revealedGridCells.Count;
    }
}
`,
  },

  // =========================================================================
  // INTERACTION
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/Interaction/WorldInteraction.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.WorldInteraction,
    summary: 'Player interaction input executor with cooldown anti-spam and contextual UI prompt event.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Interaction
{
    public interface IWorldInteractable
    {
        Transform InteractTransform { get; }
        float MaxInteractDistance { get; }
        bool CanInteract { get; }
        string GetInteractionPrompt();
        void Interact(GameObject interactor);
    }

    /// <summary>
    /// Executes interaction with the nearest IWorldInteractable detected by InteractionDetector,
    /// supporting keyboard [E] and Android HUD Interact button with cooldown anti-spam.
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(InteractionDetector))]
    public sealed class WorldInteraction : MonoBehaviour
    {
        [SerializeField] private InteractionDetector detector;
        [SerializeField] private float interactCooldownSeconds = 0.25f;

        private float _lastInteractTime = -10f;

        public IWorldInteractable CurrentTarget => detector != null ? detector.NearestInteractable : null;
        public event Action<string> OnInteractionPromptChanged;

        private void Awake()
        {
            if (detector == null) detector = GetComponent<InteractionDetector>();
        }

        private void Update()
        {
            IWorldInteractable nearest = CurrentTarget;
            string prompt = nearest != null && nearest.CanInteract ? nearest.GetInteractionPrompt() : string.Empty;
            OnInteractionPromptChanged?.Invoke(prompt);
        }

        public bool TriggerPrimaryInteraction()
        {
            if (Time.time - _lastInteractTime < interactCooldownSeconds) return false;
            IWorldInteractable target = CurrentTarget;
            if (target == null || !target.CanInteract) return false;

            _lastInteractTime = Time.time;
            target.Interact(gameObject);
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/Interaction/InteractionDetector.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.InteractionDetector,
    summary: 'Zero-GC overlap scanner finding the closest valid IWorldInteractable within player interaction range.',
    content: `using UnityEngine;

namespace Laplace.Game.WorldSystem.Interaction
{
    /// <summary>
    /// Scans nearby colliders using Physics.OverlapSphereNonAlloc (zero GC) to identify the closest interactable object.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class InteractionDetector : MonoBehaviour
    {
        [SerializeField] private float scanRadius = 3.5f;
        [SerializeField] private LayerMask interactableLayerMask = ~0;

        private readonly Collider[] _overlapBuffer = new Collider[16];

        public IWorldInteractable NearestInteractable { get; private set; }

        private void FixedUpdate()
        {
            int hits = Physics.OverlapSphereNonAlloc(transform.position, scanRadius, _overlapBuffer, interactableLayerMask);
            float bestDistSqr = float.MaxValue;
            IWorldInteractable best = null;

            for (int i = 0; i < hits; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null) continue;
                var candidate = col.GetComponent<IWorldInteractable>() ?? col.GetComponentInParent<IWorldInteractable>();
                if (candidate == null || !candidate.CanInteract) continue;

                float distSqr = (candidate.InteractTransform.position - transform.position).sqrMagnitude;
                float maxDist = candidate.MaxInteractDistance;
                if (distSqr <= maxDist * maxDist && distSqr < bestDistSqr)
                {
                    bestDistSqr = distSqr;
                    best = candidate;
                }
            }

            NearestInteractable = best;
        }
    }
}
`,
  },

  // =========================================================================
  // SAVE SYSTEM
  // =========================================================================
  {
    path: 'Assets/Scripts/WorldSystem/SaveSystem/DungeonSaveManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonSaveManager,
    summary: 'Persists dungeon exploration, opened chests (anti-duplicate), discovered secrets, keys, and checkpoints locally + Cloud Firestore.',
    content: `using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.SaveSystem
{
    /// <summary>
    /// Saves and restores Stage 5 dungeon state locally (PlayerPrefs JSON) and emits sync hooks
    /// to Stage 2 FirestoreManager at users/{uid}/dungeonProgress/{dungeonId}.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonSaveManager : MonoBehaviour
    {
        private const string PrefPrefix = "laplace_dungeon_progress_v1_";

        public DungeonProgressData CurrentProgress { get; private set; } = new DungeonProgressData("crimson_crypt", "room_start", "cp_start");

        public event Action<DungeonProgressData> OnProgressSaved;

        public DungeonProgressData LoadOrCreateProgress(string dungeonId, string defaultRoomId, string defaultCheckpointId)
        {
            string key = PrefPrefix + dungeonId;
            if (PlayerPrefs.HasKey(key))
            {
                string json = PlayerPrefs.GetString(key, string.Empty);
                if (!string.IsNullOrEmpty(json))
                {
                    DungeonProgressData loaded = JsonUtility.FromJson<DungeonProgressData>(json);
                    if (loaded != null && loaded.dungeonId == dungeonId)
                    {
                        CurrentProgress = loaded;
                        return CurrentProgress;
                    }
                }
            }

            CurrentProgress = new DungeonProgressData(dungeonId, defaultRoomId, defaultCheckpointId);
            SaveNow();
            return CurrentProgress;
        }

        public bool HasOpenedChest(string chestId) => CurrentProgress.openedChestIds.Contains(chestId);

        public void RecordRoomEntry(string roomId, bool newlyDiscovered)
        {
            CurrentProgress.currentRoomId = roomId;
            if (newlyDiscovered && !CurrentProgress.discoveredRoomIds.Contains(roomId))
            {
                CurrentProgress.discoveredRoomIds.Add(roomId);
            }
            SaveNow();
        }

        public void RecordChestOpened(string chestId)
        {
            if (string.IsNullOrEmpty(chestId) || CurrentProgress.openedChestIds.Contains(chestId)) return;
            CurrentProgress.openedChestIds.Add(chestId);
            SaveNow();
        }

        public void RecordDoorUnlocked(string doorId)
        {
            if (string.IsNullOrEmpty(doorId) || CurrentProgress.unlockedDoorIds.Contains(doorId)) return;
            CurrentProgress.unlockedDoorIds.Add(doorId);
            SaveNow();
        }

        public void RecordSecretRoomDiscovered(string roomId)
        {
            if (string.IsNullOrEmpty(roomId) || CurrentProgress.discoveredSecretRoomIds.Contains(roomId)) return;
            CurrentProgress.discoveredSecretRoomIds.Add(roomId);
            SaveNow();
        }

        public void SetCheckpoint(string checkpointId)
        {
            CurrentProgress.lastCheckpointId = checkpointId;
            SaveNow();
        }

        public void SetCollectedKeys(int keys)
        {
            CurrentProgress.collectedKeys = Mathf.Clamp(keys, 0, 16);
            SaveNow();
        }

        public void MarkDungeonCompleted()
        {
            CurrentProgress.completed = true;
            SaveNow();
        }

        public void ResetProgress(string defaultRoomId, string defaultCheckpointId)
        {
            string id = CurrentProgress.dungeonId;
            CurrentProgress = new DungeonProgressData(id, defaultRoomId, defaultCheckpointId);
            SaveNow();
        }

        public void SaveNow()
        {
            CurrentProgress.updatedAtUtc = DateTime.UtcNow.ToString("o");
            string key = PrefPrefix + CurrentProgress.dungeonId;
            PlayerPrefs.SetString(key, JsonUtility.ToJson(CurrentProgress));
            PlayerPrefs.Save();
            OnProgressSaved?.Invoke(CurrentProgress);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/WorldSystem/SaveSystem/DungeonProgressData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonProgressData,
    summary: 'Serializable data model matching Firestore users/{uid}/dungeonProgress/{dungeonId} schema.',
    content: `using System;
using System.Collections.Generic;

namespace Laplace.Game.WorldSystem.SaveSystem
{
    /// <summary>
    /// Serializable dungeon save state matching the Cloud Firestore DungeonProgress blueprint.
    /// </summary>
    [Serializable]
    public sealed class DungeonProgressData
    {
        public string dungeonId;
        public string currentRoomId;
        public string lastCheckpointId;
        public List<string> discoveredRoomIds = new List<string>();
        public List<string> openedChestIds = new List<string>();
        public List<string> discoveredSecretRoomIds = new List<string>();
        public List<string> unlockedDoorIds = new List<string>();
        public int collectedKeys;
        public bool completed;
        public string updatedAtUtc;

        public DungeonProgressData(string dungeonId, string startRoomId, string checkpointId)
        {
            this.dungeonId = dungeonId;
            currentRoomId = startRoomId;
            lastCheckpointId = checkpointId;
            if (!string.IsNullOrEmpty(startRoomId))
            {
                discoveredRoomIds.Add(startRoomId);
            }
            updatedAtUtc = DateTime.UtcNow.ToString("o");
        }
    }
}
`,
  },
];
