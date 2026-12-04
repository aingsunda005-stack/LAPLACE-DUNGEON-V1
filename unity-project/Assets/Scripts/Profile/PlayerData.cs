using System;
using Firebase.Firestore;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Represents a player's online account profile synchronized with Firestore users/{uid}.
    /// </summary>
    [Serializable]
    public sealed class PlayerData
    {
        public string Uid;
        public string PlayerId;
        public string Username;
        public string Nickname;
        public string Email;
        public string AvatarUrl;
        public string AvatarPresetId;
        public int AccountLevel;
        public int AccountExp;
        public int TotalExp;
        public bool EmailVerified;
        public DateTime RegistrationDateUtc;
        public DateTime UpdatedAtUtc;

        public static PlayerData FromFirestore(DocumentSnapshot snapshot)
        {
            if (snapshot == null || !snapshot.Exists)
            {
                return null;
            }

            var data = new PlayerData
            {
                Uid = snapshot.TryGetValue("uid", out string uid) ? uid : snapshot.Id,
                PlayerId = snapshot.TryGetValue("playerId", out string pid) ? pid : string.Empty,
                Username = snapshot.TryGetValue("username", out string uname) ? uname : string.Empty,
                Nickname = snapshot.TryGetValue("nickname", out string nick) ? nick : string.Empty,
                Email = snapshot.TryGetValue("email", out string email) ? email : string.Empty,
                AvatarUrl = snapshot.TryGetValue("avatarUrl", out string avatar) ? avatar : string.Empty,
                AvatarPresetId = snapshot.TryGetValue("avatarPresetId", out string preset) ? preset : "preset_sentinel",
                AccountLevel = snapshot.TryGetValue("accountLevel", out long lvl) ? (int)lvl : 1,
                AccountExp = snapshot.TryGetValue("accountExp", out long exp) ? (int)exp : 0,
                TotalExp = snapshot.TryGetValue("totalExp", out long total) ? (int)total : 0,
                EmailVerified = snapshot.TryGetValue("emailVerified", out bool verified) && verified
            };

            if (snapshot.TryGetValue("registrationDate", out Timestamp regTs))
            {
                data.RegistrationDateUtc = regTs.ToDateTime();
            }

            if (snapshot.TryGetValue("updatedAt", out Timestamp updTs))
            {
                data.UpdatedAtUtc = updTs.ToDateTime();
            }

            return data;
        }
    }
}
