using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Account
{
    /// <summary>
    /// Coordinates Firebase Auth session persistence without ever saving
    /// raw passwords or access tokens in PlayerPrefs.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class SessionManager : PersistentSingleton<SessionManager>
    {
        private const string RememberSessionKey = "Laplace_RememberSession";
        private bool _coldStartChecked;

        public bool RememberSession
        {
            get => PlayerPrefs.GetInt(RememberSessionKey, 1) == 1;
            set
            {
                PlayerPrefs.SetInt(RememberSessionKey, value ? 1 : 0);
                PlayerPrefs.Save();
            }
        }

        public FirebaseUser CurrentUser =>
            FirebaseManager.Instance.IsInitialized
                ? FirebaseManager.Instance.Auth.CurrentUser
                : null;

        public bool HasActiveSession => CurrentUser != null;

        /// <summary>
        /// Enforces Remember Session policy on initial launch.
        /// If the user opted out of Remember Session, clears any cached Firebase session.
        /// </summary>
        public void ApplyColdStartSessionPolicy()
        {
            if (_coldStartChecked || !FirebaseManager.Instance.IsInitialized)
            {
                return;
            }

            _coldStartChecked = true;

            if (!RememberSession && FirebaseManager.Instance.Auth.CurrentUser != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }
        }

        public void ClearLocalSession()
        {
            RememberSession = false;
            if (FirebaseManager.Instance.IsInitialized && FirebaseManager.Instance.Auth.CurrentUser != null)
            {
                FirebaseManager.Instance.Auth.SignOut();
            }
        }
    }
}
