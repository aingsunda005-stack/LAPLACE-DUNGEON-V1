using System;
using System.Threading.Tasks;
using Unity.Services.Authentication;
using UnityEngine;
using Laplace.Game.Account;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Authentication
{
    public class MultiplayerAuthentication : PersistentSingleton<MultiplayerAuthentication>
    {
        public string PlayerId { get; private set; } = string.Empty;
        public string Nickname { get; private set; } = string.Empty;
        public string AvatarPresetId { get; private set; } = "preset_sentinel";
        public int AccountLevel { get; private set; } = 1;
        public string UgsPlayerId { get; private set; } = string.Empty;
        public bool IsSessionAuthenticated { get; private set; }

        public event Action<bool, string> OnAuthStateChanged;

        public async Task<bool> AuthenticateFromAccountSystemAsync()
        {
            if (NetworkBootstrap.Instance == null || !NetworkBootstrap.Instance.IsUgsInitialized)
            {
                OnAuthStateChanged?.Invoke(false, "UGS Core is not initialized.");
                return false;
            }

            if (AuthManager.Instance == null || !AuthManager.Instance.IsSignedIn)
            {
                OnAuthStateChanged?.Invoke(false, "Please log in via Stage 2 Account System first.");
                return false;
            }

            PlayerData profile = ProfileManager.Instance != null ? ProfileManager.Instance.CurrentProfile : null;
            if (profile == null)
            {
                OnAuthStateChanged?.Invoke(false, "Player profile is not loaded.");
                return false;
            }

            PlayerId = profile.playerId;
            Nickname = profile.nickname;
            AvatarPresetId = profile.avatarPresetId;
            AccountLevel = Mathf.Max(1, profile.accountLevel);

            try
            {
                if (!AuthenticationService.Instance.IsSignedIn)
                {
                    await AuthenticationService.Instance.SignInAnonymouslyAsync();
                }

                UgsPlayerId = AuthenticationService.Instance.PlayerId;
                IsSessionAuthenticated = SessionValidator.IsLocalSessionValid(PlayerId, Nickname, UgsPlayerId);
                OnAuthStateChanged?.Invoke(IsSessionAuthenticated, IsSessionAuthenticated
                    ? $"Authenticated as {Nickname} ({PlayerId})"
                    : "Session validation failed.");
                return IsSessionAuthenticated;
            }
            catch (Exception ex)
            {
                IsSessionAuthenticated = false;
                NetworkLogger.LogError($"Multiplayer Auth failed: {ex.Message}");
                OnAuthStateChanged?.Invoke(false, ex.Message);
                return false;
            }
        }

        public void LogoutMultiplayer()
        {
            if (AuthenticationService.Instance != null && AuthenticationService.Instance.IsSignedIn)
            {
                AuthenticationService.Instance.SignOut();
            }
            IsSessionAuthenticated = false;
            UgsPlayerId = string.Empty;
            OnAuthStateChanged?.Invoke(false, "Signed out of multiplayer services.");
        }
    }
}
