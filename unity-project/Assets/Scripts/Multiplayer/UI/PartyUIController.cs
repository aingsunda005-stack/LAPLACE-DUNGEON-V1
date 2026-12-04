using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Party;

namespace Laplace.Game.Multiplayer.UI
{
    public class PartyUIController : MonoBehaviour
    {
        [SerializeField] private PartyManager partyManager;
        [SerializeField] private TMP_InputField invitePlayerIdInput;
        [SerializeField] private TMP_InputField chatInput;
        [SerializeField] private TMP_Text partyMembersText;
        [SerializeField] private TMP_Text chatLogText;
        [SerializeField] private Button createPartyButton;
        [SerializeField] private Button inviteButton;
        [SerializeField] private Button readyButton;
        [SerializeField] private Button sendChatButton;

        private void Start()
        {
            createPartyButton?.onClick.AddListener(OnCreateParty);
            inviteButton?.onClick.AddListener(OnInvite);
            readyButton?.onClick.AddListener(OnToggleReady);
            sendChatButton?.onClick.AddListener(OnSendChat);

            if (partyManager != null)
            {
                partyManager.OnPartyChanged += RefreshMembers;
                partyManager.OnPartyChatReceived += (sender, msg) =>
                {
                    if (chatLogText != null) chatLogText.text += $"
{sender}: {msg}";
                };
            }
        }

        private void OnCreateParty()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null) return;
            partyManager.CreatePartyServerRpc(auth.PlayerId, auth.Nickname, "warrior", auth.AccountLevel);
        }

        private void OnInvite()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null || invitePlayerIdInput == null) return;
            partyManager.InvitePlayerServerRpc(auth.PlayerId, invitePlayerIdInput.text, auth.Nickname);
        }

        private void OnToggleReady()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null) return;
            partyManager.ToggleReadyServerRpc(auth.PlayerId);
        }

        private void OnSendChat()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null || chatInput == null) return;
            partyManager.SendChatServerRpc(auth.Nickname, chatInput.text);
            chatInput.text = string.Empty;
        }

        private void RefreshMembers()
        {
            if (partyMembersText == null || partyManager == null) return;
            string summary = "";
            foreach (var m in partyManager.Members)
            {
                summary += $"{m.nickname} [Lv.{m.level}] {(m.isLeader ? "(Leader)" : "")} {(m.isReady ? "READY" : "WAIT")}
";
            }
            partyMembersText.text = summary;
        }
    }
}
