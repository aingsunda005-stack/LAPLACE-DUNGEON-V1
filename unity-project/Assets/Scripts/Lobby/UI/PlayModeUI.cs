using System.Collections;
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
