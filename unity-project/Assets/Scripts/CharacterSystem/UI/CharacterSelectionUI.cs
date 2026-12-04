using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Profile;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterSelectionUI : MonoBehaviour
    {
        [Header("Info Labels")]
        [SerializeField] private TMP_Text characterNameText;
        [SerializeField] private TMP_Text characterClassText;
        [SerializeField] private TMP_Text characterDescriptionText;
        [SerializeField] private TMP_Text playerIdOwnerText;
        [SerializeField] private GameObject selectedIndicatorBadge;
        [SerializeField] private Button selectCharacterButton;

        [Header("Class Roster Buttons")]
        [SerializeField] private Button warriorButton;
        [SerializeField] private Button mageButton;
        [SerializeField] private Button archerButton;
        [SerializeField] private Button rogueButton;

        [Header("3D Preview Turntable")]
        [SerializeField] private Transform previewPivot;
        [SerializeField] private float rotateDragSpeed = 0.35f;

        private string _previewingCharacterId = "warrior";

        private void Awake()
        {
            warriorButton?.onClick.AddListener(() => PreviewClass("warrior"));
            mageButton?.onClick.AddListener(() => PreviewClass("mage"));
            archerButton?.onClick.AddListener(() => PreviewClass("archer"));
            rogueButton?.onClick.AddListener(() => PreviewClass("rogue"));
            selectCharacterButton?.onClick.AddListener(ConfirmSelectCharacter);
        }

        private void OnEnable()
        {
            if (CharacterManager.Instance != null)
            {
                CharacterManager.Instance.OnSelectedCharacterChanged += HandleSelectedChanged;
                string activeId = CharacterManager.Instance.ActiveCharacterData != null
                    ? CharacterManager.Instance.ActiveCharacterData.characterId
                    : "warrior";
                PreviewClass(activeId);
            }
            RefreshOwnerLabel();
        }

        private void OnDisable()
        {
            if (CharacterManager.Instance != null)
            {
                CharacterManager.Instance.OnSelectedCharacterChanged -= HandleSelectedChanged;
            }
        }

        public void PreviewClass(string characterId)
        {
            _previewingCharacterId = characterId;
            if (CharacterManager.Instance == null) return;

            CharacterData data = CharacterManager.Instance.FindById(characterId);
            if (data == null) return;

            if (characterNameText != null) characterNameText.text = data.characterName;
            if (characterClassText != null) characterClassText.text = data.characterClass.ToString().ToUpperInvariant();
            if (characterDescriptionText != null) characterDescriptionText.text = data.characterDescription;

            if (previewPivot != null)
            {
                CharacterManager.Instance.SpawnCharacterInstance(data, previewPivot, isLobbyPreview: true);
            }

            UpdateSelectedIndicator();
        }

        public void ConfirmSelectCharacter()
        {
            CharacterManager.Instance?.SelectCharacter(_previewingCharacterId, syncWithBackend: true);
            UpdateSelectedIndicator();
        }

        public void RotatePreviewYaw(float pointerDeltaX)
        {
            if (previewPivot == null) return;
            previewPivot.Rotate(Vector3.up, -pointerDeltaX * rotateDragSpeed, Space.World);
        }

        private void HandleSelectedChanged(CharacterData _) => UpdateSelectedIndicator();

        private void UpdateSelectedIndicator()
        {
            string activeId = CharacterManager.Instance?.ActiveCharacterData?.characterId ?? string.Empty;
            bool isSelected = string.Equals(activeId, _previewingCharacterId, System.StringComparison.OrdinalIgnoreCase);

            if (selectedIndicatorBadge != null) selectedIndicatorBadge.SetActive(isSelected);
            if (selectCharacterButton != null) selectCharacterButton.interactable = !isSelected;
        }

        private void RefreshOwnerLabel()
        {
            if (playerIdOwnerText == null) return;
            string pid = ProfileManager.Instance != null && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "Guest";
            playerIdOwnerText.text = $"Player ID: {pid}";
        }
    }
}
