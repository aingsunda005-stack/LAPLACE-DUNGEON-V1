using System;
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
