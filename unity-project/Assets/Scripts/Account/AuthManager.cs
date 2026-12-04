using System;
using System.Threading.Tasks;
using Firebase.Auth;
using Laplace.Game.Database;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Account
{
    public enum AuthDestination
    {
        ConfigurationRequired,
        Login,
        EmailVerification,
        Profile
    }

    /// <summary>
    /// Orchestrates Firebase Auth initialization, session restoration,
    /// verification gating, and state notifications across Account UI screens.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AuthManager : PersistentSingleton<AuthManager>
    {
        public event Action<AuthDestination, string> OnAuthStateResolved;
        public event Action<string> OnAuthError;

        public FirebaseUser CurrentUser => SessionManager.Instance.CurrentUser;
        public bool IsSignedIn => CurrentUser != null;
        public bool IsEmailVerified => CurrentUser != null && CurrentUser.IsEmailVerified;

        private bool _subscribed;

        public async Task<AuthDestination> InitializeAndResolveAsync()
        {
            bool ok = await FirebaseManager.Instance.EnsureInitializedAsync();
            if (!ok)
            {
                string msg = FirebaseManager.Instance.LastErrorMessage;
                OnAuthStateResolved?.Invoke(AuthDestination.ConfigurationRequired, msg);
                return AuthDestination.ConfigurationRequired;
            }

            SubscribeAuthEvents();
            SessionManager.Instance.ApplyColdStartSessionPolicy();
            return await EvaluateCurrentUserAsync();
        }

        public async Task<AuthDestination> EvaluateCurrentUserAsync()
        {
            FirebaseUser user = CurrentUser;
            if (user == null)
            {
                ProfileManager.Instance.ClearCachedProfile();
                OnAuthStateResolved?.Invoke(AuthDestination.Login, "Silakan masuk ke akun Anda.");
                return AuthDestination.Login;
            }

            try
            {
                await user.ReloadAsync();
            }
            catch (Exception ex)
            {
                OnAuthError?.Invoke($"Gagal menyegarkan sesi: {ex.Message}");
            }

            await ProfileManager.Instance.LoadProfileAsync(user.UserId);

            if (!user.IsEmailVerified)
            {
                OnAuthStateResolved?.Invoke(AuthDestination.EmailVerification, "Email belum diverifikasi.");
                return AuthDestination.EmailVerification;
            }

            if (ProfileManager.Instance.CurrentProfile != null && !ProfileManager.Instance.CurrentProfile.EmailVerified)
            {
                await FirestoreManager.Instance.SyncEmailVerifiedAsync(user.UserId);
                await ProfileManager.Instance.LoadProfileAsync(user.UserId);
            }

            OnAuthStateResolved?.Invoke(AuthDestination.Profile, "Sesi aktif.");
            return AuthDestination.Profile;
        }

        private void SubscribeAuthEvents()
        {
            if (_subscribed || FirebaseManager.Instance.Auth == null)
            {
                return;
            }

            FirebaseManager.Instance.Auth.StateChanged += HandleFirebaseAuthStateChanged;
            _subscribed = true;
        }

        private void HandleFirebaseAuthStateChanged(object sender, EventArgs args)
        {
            if (FirebaseManager.Instance.Auth.CurrentUser == null)
            {
                ProfileManager.Instance.ClearCachedProfile();
            }
        }

        private void OnDestroy()
        {
            if (_subscribed && FirebaseManager.HasInstance && FirebaseManager.Instance.Auth != null)
            {
                FirebaseManager.Instance.Auth.StateChanged -= HandleFirebaseAuthStateChanged;
            }
        }
    }
}
