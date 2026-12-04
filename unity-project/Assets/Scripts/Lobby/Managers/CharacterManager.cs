using System;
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
