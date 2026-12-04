using System;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Database;
using Laplace.Game.Level;
using Laplace.Game.Utilities;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Coordinates fetching and broadcasting the player's latest profile from Cloud Firestore.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ProfileManager : PersistentSingleton<ProfileManager>
    {
        public event Action<PlayerData> OnProfileUpdated;

        public PlayerData CurrentProfile { get; private set; }

        public async Task<PlayerData> LoadProfileAsync(string uid)
        {
            if (string.IsNullOrEmpty(uid))
            {
                CurrentProfile = null;
                OnProfileUpdated?.Invoke(null);
                return null;
            }

            PlayerData fetched = await FirestoreManager.Instance.GetPlayerProfileAsync(uid);
            CurrentProfile = fetched;

            if (fetched != null)
            {
                AccountLevelManager.Instance.SyncFromProfile(fetched);
            }

            OnProfileUpdated?.Invoke(CurrentProfile);
            return CurrentProfile;
        }

        public async Task<PlayerData> RefreshCurrentProfileAsync()
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return null;
            }

            return await LoadProfileAsync(AuthManager.Instance.CurrentUser.UserId);
        }

        public void ClearCachedProfile()
        {
            CurrentProfile = null;
            OnProfileUpdated?.Invoke(null);
        }
    }
}
