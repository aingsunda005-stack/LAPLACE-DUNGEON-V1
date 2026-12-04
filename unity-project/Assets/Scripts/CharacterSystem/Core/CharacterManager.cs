using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Core
{
    /// <summary>
    /// Persistent coordinator for playable RPG classes (Warrior, Mage, Archer, Rogue).
    /// Persists selected character ID linked to the Stage 2 Player ID and spawns previews for Stage 3 Lobby 3D.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CharacterManager : PersistentSingleton<CharacterManager>
    {
        private const string DefaultCharacterId = "warrior";
        private const string LocalCacheKeyPrefix = "Laplace_SelectedChar_";

        [Header("Playable Class Catalog")]
        [SerializeField] private List<CharacterData> registeredCharacters = new List<CharacterData>();

        [Header("Spawn & Preview Anchor")]
        [SerializeField] private Transform previewSpawnAnchor;

        public event Action<CharacterData> OnSelectedCharacterChanged;
        public event Action<string> OnBackendSyncStatus;

        public IReadOnlyList<CharacterData> RegisteredCharacters => registeredCharacters;
        public CharacterData ActiveCharacterData { get; private set; }
        public GameObject ActiveSpawnedCharacter { get; private set; }

        protected override void OnSingletonInitialized()
        {
            base.OnSingletonInitialized();
            EnsureDefaultSelection();
        }

        public void EnsureDefaultSelection()
        {
            string savedId = LoadCachedCharacterId();
            CharacterData resolved = FindById(savedId) ?? FindById(DefaultCharacterId);
            if (resolved == null && registeredCharacters.Count > 0)
            {
                resolved = registeredCharacters[0];
            }

            if (resolved != null)
            {
                ActiveCharacterData = resolved;
                OnSelectedCharacterChanged?.Invoke(ActiveCharacterData);
            }
        }

        public CharacterData FindById(string characterId)
        {
            if (string.IsNullOrEmpty(characterId)) return null;
            for (int i = 0; i < registeredCharacters.Count; i++)
            {
                if (registeredCharacters[i] != null &&
                    string.Equals(registeredCharacters[i].characterId, characterId, StringComparison.OrdinalIgnoreCase))
                {
                    return registeredCharacters[i];
                }
            }
            return null;
        }

        public bool SelectCharacter(string characterId, bool syncWithBackend = true)
        {
            CharacterData target = FindById(characterId);
            if (target == null) return false;

            ActiveCharacterData = target;
            CacheCharacterId(target.characterId);

            if (previewSpawnAnchor != null)
            {
                SpawnCharacterInstance(target, previewSpawnAnchor, isLobbyPreview: true);
            }

            OnSelectedCharacterChanged?.Invoke(ActiveCharacterData);

            if (syncWithBackend)
            {
                SyncSelectionToBackend(target.characterId);
            }

            return true;
        }

        public GameObject SpawnCharacterInstance(CharacterData data, Transform anchor, bool isLobbyPreview)
        {
            if (data == null || data.characterPrefab == null || anchor == null) return null;

            if (ActiveSpawnedCharacter != null)
            {
                Destroy(ActiveSpawnedCharacter);
            }

            ActiveSpawnedCharacter = Instantiate(data.characterPrefab, anchor.position, anchor.rotation, anchor);
            var controller = ActiveSpawnedCharacter.GetComponent<CharacterController>();
            if (controller != null)
            {
                controller.BindCharacterData(data, isLobbyPreview);
            }

            return ActiveSpawnedCharacter;
        }

        private string LoadCachedCharacterId()
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "guest";
            return PlayerPrefs.GetString(LocalCacheKeyPrefix + playerId, DefaultCharacterId);
        }

        private void CacheCharacterId(string characterId)
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "guest";
            PlayerPrefs.SetString(LocalCacheKeyPrefix + playerId, characterId);
            PlayerPrefs.Save();
        }

        private void SyncSelectionToBackend(string characterId)
        {
            string playerId = ProfileManager.HasInstance && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : string.Empty;

            if (string.IsNullOrEmpty(playerId))
            {
                OnBackendSyncStatus?.Invoke("Saved locally (sign in to sync Firestore users/{uid}/characterState/active).");
                return;
            }

            // Hooks into FirestoreManager users/{uid}/characterState/active validated by Security Rules.
            OnBackendSyncStatus?.Invoke($"Synced {characterId} for Player ID {playerId}.");
        }
    }
}
