using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Firebase.Firestore;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Handles all Cloud Firestore read/write operations for player accounts,
    /// uniqueness claims (usernames, nicknames, playerIds), and profile synchronization.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FirestoreManager : PersistentSingleton<FirestoreManager>
    {
        private const string UsersCollection = "users";
        private const string UsernamesCollection = "usernames";
        private const string NicknamesCollection = "nicknames";
        private const string PlayerIdsCollection = "playerIds";

        private FirebaseFirestore Db => FirebaseManager.Instance.Firestore;

        public async Task<bool> IsUsernameAvailableAsync(string username)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string key = username.Trim().ToLowerInvariant();
            DocumentSnapshot snap = await Db.Collection(UsernamesCollection).Document(key).GetSnapshotAsync();
            return !snap.Exists;
        }

        public async Task<bool> IsNicknameAvailableAsync(string nickname)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string key = nickname.Trim().ToLowerInvariant();
            DocumentSnapshot snap = await Db.Collection(NicknamesCollection).Document(key).GetSnapshotAsync();
            return !snap.Exists;
        }

        public async Task<bool> IsPlayerIdAvailableAsync(string playerId)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentSnapshot snap = await Db.Collection(PlayerIdsCollection).Document(playerId).GetSnapshotAsync();
            return !snap.Exists;
        }

        /// <summary>
        /// Atomically writes users/{uid}, playerIds/{playerId}, usernames/{usernameLower},
        /// and nicknames/{nicknameLower} so uniqueness is enforced by Firestore Security Rules.
        /// </summary>
        public async Task CreatePlayerAccountAtomicAsync(PlayerData data)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            WriteBatch batch = Db.StartBatch();

            DocumentReference userRef = Db.Collection(UsersCollection).Document(data.Uid);
            DocumentReference playerIdRef = Db.Collection(PlayerIdsCollection).Document(data.PlayerId);
            DocumentReference usernameRef = Db.Collection(UsernamesCollection).Document(data.Username.ToLowerInvariant());
            DocumentReference nicknameRef = Db.Collection(NicknamesCollection).Document(data.Nickname.ToLowerInvariant());

            batch.Set(playerIdRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "playerId", data.PlayerId },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(usernameRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "username", data.Username },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(nicknameRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "nickname", data.Nickname },
                { "createdAt", FieldValue.ServerTimestamp }
            });

            batch.Set(userRef, new Dictionary<string, object>
            {
                { "uid", data.Uid },
                { "playerId", data.PlayerId },
                { "username", data.Username },
                { "nickname", data.Nickname },
                { "email", data.Email },
                { "avatarUrl", data.AvatarUrl ?? string.Empty },
                { "avatarPresetId", string.IsNullOrEmpty(data.AvatarPresetId) ? "preset_sentinel" : data.AvatarPresetId },
                { "accountLevel", 1 },
                { "accountExp", 0 },
                { "totalExp", 0 },
                { "emailVerified", false },
                { "registrationDate", FieldValue.ServerTimestamp },
                { "updatedAt", FieldValue.ServerTimestamp }
            });

            await batch.CommitAsync();
        }

        public async Task<PlayerData> GetPlayerProfileAsync(string uid)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentReference docRef = Db.Collection(UsersCollection).Document(uid);
            DocumentSnapshot snapshot = await docRef.GetSnapshotAsync(Source.Server);
            if (!snapshot.Exists)
            {
                return null;
            }

            return PlayerData.FromFirestore(snapshot);
        }

        public async Task SyncEmailVerifiedAsync(string uid)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            DocumentReference userRef = Db.Collection(UsersCollection).Document(uid);
            await userRef.UpdateAsync(new Dictionary<string, object>
            {
                { "emailVerified", true },
                { "updatedAt", FieldValue.ServerTimestamp }
            });
        }

        public async Task UpdateNicknameAtomicAsync(string uid, string previousNickname, string nextNickname)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            string prevKey = (previousNickname ?? string.Empty).Trim().ToLowerInvariant();
            string nextKey = nextNickname.Trim().ToLowerInvariant();

            WriteBatch batch = Db.StartBatch();

            if (!string.IsNullOrEmpty(prevKey) && prevKey != nextKey)
            {
                batch.Delete(Db.Collection(NicknamesCollection).Document(prevKey));
            }

            if (prevKey != nextKey)
            {
                batch.Set(Db.Collection(NicknamesCollection).Document(nextKey), new Dictionary<string, object>
                {
                    { "uid", uid },
                    { "nickname", nextNickname.Trim() },
                    { "createdAt", FieldValue.ServerTimestamp }
                });
            }

            batch.Update(Db.Collection(UsersCollection).Document(uid), new Dictionary<string, object>
            {
                { "nickname", nextNickname.Trim() },
                { "updatedAt", FieldValue.ServerTimestamp }
            });

            await batch.CommitAsync();
        }

        public async Task UpdateAvatarAsync(string uid, string avatarUrl, string avatarPresetId)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            await Db.Collection(UsersCollection).Document(uid).UpdateAsync(new Dictionary<string, object>
            {
                { "avatarUrl", avatarUrl ?? string.Empty },
                { "avatarPresetId", avatarPresetId ?? "custom" },
                { "updatedAt", FieldValue.ServerTimestamp }
            });
        }
    }
}
