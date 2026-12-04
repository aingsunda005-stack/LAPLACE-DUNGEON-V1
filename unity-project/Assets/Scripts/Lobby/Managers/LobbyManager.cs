using System;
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
