using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class PartyMemberSlot
    {
        public int slotIndex;
        public bool isOccupied;
        public bool isLeader;
        public string playerId;
        public string nickname;
        public string avatarPresetId;
        public bool isReady;
    }

    /// <summary>
    /// Manages up to 4 Battle Royale Squad Party slots locally in UI structure,
    /// ready to bind to Photon/Relay/Firebase Realtime backend in Stage 4.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class PartyUIManager : MonoBehaviour
    {
        public const int MaxPartySlots = 4;

        public event Action OnPartyChanged;
        private readonly List<PartyMemberSlot> _slots = new List<PartyMemberSlot>(MaxPartySlots);
        public IReadOnlyList<PartyMemberSlot> Slots => _slots;

        public string LocalPlayerId { get; private set; }
        public bool IsLocalPlayerLeader => _slots.Count > 0 && _slots[0].isOccupied && _slots[0].playerId == LocalPlayerId && _slots[0].isLeader;

        private void Awake()
        {
            InitializeSoloLeaderParty("1000000001", "Player", "preset_sentinel");
        }

        public void InitializeSoloLeaderParty(string leaderPlayerId, string leaderNickname, string avatarPresetId)
        {
            LocalPlayerId = leaderPlayerId;
            _slots.Clear();

            _slots.Add(new PartyMemberSlot
            {
                slotIndex = 0,
                isOccupied = true,
                isLeader = true,
                playerId = leaderPlayerId,
                nickname = leaderNickname,
                avatarPresetId = avatarPresetId,
                isReady = true
            });

            for (int i = 1; i < MaxPartySlots; i++)
            {
                _slots.Add(new PartyMemberSlot { slotIndex = i, isOccupied = false });
            }

            OnPartyChanged?.Invoke();
        }

        public bool InviteFriendToNextEmptySlot(FriendRecord friend)
        {
            if (friend == null || _slots.Exists(s => s.isOccupied && s.playerId == friend.playerId))
            {
                return false;
            }

            for (int i = 1; i < _slots.Count; i++)
            {
                if (!_slots[i].isOccupied)
                {
                    _slots[i].isOccupied = true;
                    _slots[i].isLeader = false;
                    _slots[i].playerId = friend.playerId;
                    _slots[i].nickname = friend.nickname;
                    _slots[i].avatarPresetId = friend.avatarPresetId;
                    _slots[i].isReady = false;
                    OnPartyChanged?.Invoke();
                    return true;
                }
            }

            return false;
        }

        public bool KickMember(int slotIndex)
        {
            if (!IsLocalPlayerLeader || slotIndex <= 0 || slotIndex >= _slots.Count || !_slots[slotIndex].isOccupied)
            {
                return false;
            }

            _slots[slotIndex] = new PartyMemberSlot { slotIndex = slotIndex, isOccupied = false };
            OnPartyChanged?.Invoke();
            return true;
        }

        public void LeaveParty()
        {
            string nick = _slots.Count > 0 ? _slots[0].nickname : "Player";
            string preset = _slots.Count > 0 ? _slots[0].avatarPresetId : "preset_sentinel";
            InitializeSoloLeaderParty(LocalPlayerId, nick, preset);
        }
    }
}
