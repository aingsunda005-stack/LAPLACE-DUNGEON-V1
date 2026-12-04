using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Room;

namespace Laplace.Game.Multiplayer.UI
{
    public class RoomUIController : MonoBehaviour
    {
        [SerializeField] private TMP_InputField roomNameInput;
        [SerializeField] private TMP_InputField passwordInput;
        [SerializeField] private TMP_InputField joinRoomIdInput;
        [SerializeField] private TMP_Text activeRoomHeaderText;
        [SerializeField] private Button createRoomButton;
        [SerializeField] private Button joinRoomButton;
        [SerializeField] private Button copyRoomIdButton;
        [SerializeField] private Button leaveRoomButton;

        private RoomCreator creator;
        private RoomJoiner joiner;

        private void Start()
        {
            creator = FindObjectOfType<RoomCreator>();
            joiner = FindObjectOfType<RoomJoiner>();

            createRoomButton?.onClick.AddListener(OnCreateClicked);
            joinRoomButton?.onClick.AddListener(OnJoinClicked);
            copyRoomIdButton?.onClick.AddListener(OnCopyIdClicked);
            leaveRoomButton?.onClick.AddListener(() => _ = RoomManager.Instance?.LeaveRoomAsync());

            if (RoomManager.Instance != null)
                RoomManager.Instance.OnRoomUpdated += RefreshRoomHeader;
        }

        private async void OnCreateClicked()
        {
            if (creator == null) return;
            var settings = new RoomSettings
            {
                roomName = string.IsNullOrWhiteSpace(roomNameInput?.text) ? "Laplace Co-op" : roomNameInput.text,
                password = passwordInput != null ? passwordInput.text : string.Empty
            };
            await creator.CreateRoomAsync(settings);
        }

        private async void OnJoinClicked()
        {
            if (joiner == null || joinRoomIdInput == null) return;
            await joiner.JoinRoomByIdAsync(joinRoomIdInput.text, passwordInput != null ? passwordInput.text : string.Empty);
        }

        private void OnCopyIdClicked()
        {
            string code = RoomManager.Instance?.CurrentRoom?.roomId;
            if (!string.IsNullOrEmpty(code)) GUIUtility.systemCopyBuffer = code;
        }

        private void RefreshRoomHeader(RoomInfoSnapshot snapshot)
        {
            if (activeRoomHeaderText == null || snapshot == null) return;
            activeRoomHeaderText.text = $"{snapshot.roomName} ({snapshot.roomId}) · {snapshot.currentPlayers}/{snapshot.maxPlayers}";
        }
    }
}
