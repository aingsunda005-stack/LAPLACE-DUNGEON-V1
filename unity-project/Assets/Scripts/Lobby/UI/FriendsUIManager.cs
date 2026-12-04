using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Laplace.Game.Database;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.Lobby.UI
{
    [Serializable]
    public sealed class FriendRecord
    {
        public string uid;
        public string playerId;
        public string nickname;
        public string avatarPresetId;
        public int accountLevel;
        public bool isOnline;
    }

    /// <summary>
    /// Manages Friends UI list, online/offline filtering, player search, add/remove actions,
    /// and Stage 2 Firebase Firestore /playerIds/{playerId} integration structure.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FriendsUIManager : MonoBehaviour
    {
        [SerializeField] private InputField searchInputField;
        [SerializeField] private Button searchButton;
        [SerializeField] private Text previewNicknameText;
        [SerializeField] private Text previewPlayerIdText;
        [SerializeField] private Text previewStatusText;

        private readonly List<FriendRecord> _friends = new List<FriendRecord>();
        public IReadOnlyList<FriendRecord> Friends => _friends;
        public FriendRecord PreviewedFriend { get; private set; }

        private void Awake()
        {
            if (searchButton != null)
            {
                searchButton.onClick.AddListener(() => _ = SearchPlayerByIdAsync(searchInputField != null ? searchInputField.text : string.Empty));
            }
        }

        public async Task<FriendRecord> SearchPlayerByIdAsync(string playerId)
        {
            string trimmed = (playerId ?? string.Empty).Trim();
            if (trimmed.Length != 10)
            {
                if (previewStatusText != null) previewStatusText.text = "Masukkan Player ID 10 digit untuk mencari.";
                return null;
            }

            if (FirebaseManager.HasInstance && FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Firestore != null)
            {
                var docSnap = await FirebaseManager.Instance.Firestore.Collection("playerIds").Document(trimmed).GetSnapshotAsync();
                if (!docSnap.Exists)
                {
                    if (previewStatusText != null) previewStatusText.text = "Player ID tidak ditemukan.";
                    return null;
                }

                string foundUid = docSnap.TryGetValue("uid", out string u) ? u : string.Empty;
                var found = new FriendRecord
                {
                    uid = foundUid,
                    playerId = trimmed,
                    nickname = $"Player_{trimmed.Substring(6)}",
                    avatarPresetId = "preset_sentinel",
                    accountLevel = 1,
                    isOnline = false
                };
                PreviewFriend(found);
                return found;
            }

            if (previewStatusText != null) previewStatusText.text = "Firebase belum aktif pada sesi Editor ini.";
            return null;
        }

        public bool AddFriend(FriendRecord record)
        {
            if (record == null || _friends.Exists(f => f.playerId == record.playerId))
            {
                return false;
            }
            _friends.Add(record);
            return true;
        }

        public bool RemoveFriend(string playerId)
        {
            int removed = _friends.RemoveAll(f => f.playerId == playerId);
            if (PreviewedFriend != null && PreviewedFriend.playerId == playerId)
            {
                PreviewedFriend = null;
            }
            return removed > 0;
        }

        public void PreviewFriend(FriendRecord friend)
        {
            PreviewedFriend = friend;
            if (friend == null) return;

            if (previewNicknameText != null) previewNicknameText.text = friend.nickname;
            if (previewPlayerIdText != null) previewPlayerIdText.text = $"ID: {friend.playerId}";
            if (previewStatusText != null) previewStatusText.text = friend.isOnline ? "Online" : "Offline";
        }
    }
}
