using Laplace.Game.Lobby.Managers;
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
