using System;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Handles clean user logout: clears Firebase session, clears cached profile data,
    /// resets Remember Session flag, and notifies UI to return to Login Screen.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LogoutManager : PersistentSingleton<LogoutManager>
    {
        public event Action OnLoggedOut;

        public void Logout()
        {
            if (FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Auth != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }

            SessionManager.Instance.ClearLocalSession();
            ProfileManager.Instance.ClearCachedProfile();
            OnLoggedOut?.Invoke();
        }
    }
}
