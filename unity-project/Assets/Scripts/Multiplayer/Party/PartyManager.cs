using System;
using System.Collections.Generic;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Party
{
    public class PartyManager : NetworkBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;

        public NetworkList<PartyMember> Members { get; private set; }
        public List<PartyInvitation> PendingInvites { get; } = new List<PartyInvitation>();

        public event Action OnPartyChanged;
        public event Action<string, string> OnPartyChatReceived;
        public event Action<PartyInvitation> OnInvitationReceived;

        private string leaderPlayerId = string.Empty;

        private void Awake()
        {
            Members = new NetworkList<PartyMember>();
        }

        public override void OnNetworkSpawn()
        {
            Members.OnListChanged += _ => OnPartyChanged?.Invoke();
        }

        [ServerRpc(RequireOwnership = false)]
        public void CreatePartyServerRpc(string playerId, string nickname, string characterId, int level)
        {
            Members.Clear();
            leaderPlayerId = playerId;
            Members.Add(new PartyMember
            {
                playerId = playerId,
                nickname = nickname,
                characterId = characterId,
                level = Mathf.Max(1, level),
                isLeader = true,
                isReady = true
            });
        }

        [ServerRpc(RequireOwnership = false)]
        public void InvitePlayerServerRpc(string requesterPlayerId, string targetPlayerId, string fromNickname)
        {
            if (requesterPlayerId != leaderPlayerId)
            {
                NetworkLogger.LogWarning("Rejected party invite: requester is not party leader.");
                return;
            }

            int cap = networkConfig != null ? networkConfig.maxPartyMembers : 4;
            if (Members.Count >= cap) return;

            NotifyInvitationClientRpc(Guid.NewGuid().ToString("N"), fromNickname, requesterPlayerId, targetPlayerId);
        }

        [ClientRpc]
        private void NotifyInvitationClientRpc(string inviteId, string fromNick, string fromId, string targetId)
        {
            var invite = new PartyInvitation
            {
                inviteId = inviteId,
                fromPlayerId = fromId,
                fromNickname = fromNick,
                targetPlayerId = targetId
            };
            PendingInvites.Add(invite);
            OnInvitationReceived?.Invoke(invite);
        }

        [ServerRpc(RequireOwnership = false)]
        public void AcceptInvitationServerRpc(string playerId, string nickname, string characterId, int level)
        {
            int cap = networkConfig != null ? networkConfig.maxPartyMembers : 4;
            if (Members.Count >= cap) return;

            for (int i = 0; i < Members.Count; i++)
            {
                if (Members[i].playerId.ToString() == playerId) return;
            }

            Members.Add(new PartyMember
            {
                playerId = playerId,
                nickname = nickname,
                characterId = characterId,
                level = Mathf.Max(1, level),
                isLeader = false,
                isReady = false
            });
        }

        [ServerRpc(RequireOwnership = false)]
        public void ToggleReadyServerRpc(string playerId)
        {
            for (int i = 0; i < Members.Count; i++)
            {
                if (Members[i].playerId.ToString() == playerId)
                {
                    var m = Members[i];
                    m.isReady = !m.isReady;
                    Members[i] = m;
                    return;
                }
            }
        }

        [ServerRpc(RequireOwnership = false)]
        public void KickMemberServerRpc(string requesterPlayerId, string targetPlayerId)
        {
            if (requesterPlayerId != leaderPlayerId || requesterPlayerId == targetPlayerId) return;
            RemoveMemberInternal(targetPlayerId);
        }

        [ServerRpc(RequireOwnership = false)]
        public void SendChatServerRpc(string senderNickname, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;
            string safe = message.Trim();
            if (safe.Length > 140) safe = safe.Substring(0, 140);
            BroadcastChatClientRpc(senderNickname, safe);
        }

        [ClientRpc]
        private void BroadcastChatClientRpc(FixedString64Bytes sender, FixedString128Bytes message)
        {
            OnPartyChatReceived?.Invoke(sender.ToString(), message.ToString());
        }

        public void HandleDisconnectCleanup(string playerId)
        {
            if (!IsServer) return;
            RemoveMemberInternal(playerId);
        }

        private void RemoveMemberInternal(string playerId)
        {
            for (int i = Members.Count - 1; i >= 0; i--)
            {
                if (Members[i].playerId.ToString() == playerId)
                {
                    Members.RemoveAt(i);
                    break;
                }
            }

            if (Members.Count > 0 && playerId == leaderPlayerId)
            {
                var next = Members[0];
                next.isLeader = true;
                leaderPlayerId = next.playerId.ToString();
                Members[0] = next;
            }
        }
    }
}
