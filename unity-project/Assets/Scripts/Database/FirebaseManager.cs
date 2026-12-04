using System;
using System.Threading.Tasks;
using Firebase;
using Firebase.Auth;
using Firebase.Firestore;
using Firebase.Storage;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Central initializer for Firebase Authentication, Cloud Firestore, and Firebase Storage.
    /// Validates dependencies and configuration without falling back to fake auth.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class FirebaseManager : PersistentSingleton<FirebaseManager>
    {
        public event Action OnFirebaseInitialized;
        public event Action<string> OnFirebaseConfigurationError;

        public bool IsInitialized { get; private set; }
        public bool IsInitializing { get; private set; }
        public string LastErrorMessage { get; private set; }

        public FirebaseApp App { get; private set; }
        public FirebaseAuth Auth { get; private set; }
        public FirebaseFirestore Firestore { get; private set; }
        public FirebaseStorage Storage { get; private set; }

        private Task<bool> _initializationTask;

        public Task<bool> EnsureInitializedAsync()
        {
            if (IsInitialized)
            {
                return Task.FromResult(true);
            }

            if (_initializationTask != null && !_initializationTask.IsCompleted)
            {
                return _initializationTask;
            }

            _initializationTask = InitializeInternalAsync();
            return _initializationTask;
        }

        private async Task<bool> InitializeInternalAsync()
        {
            IsInitializing = true;
            LastErrorMessage = string.Empty;

            try
            {
                DependencyStatus dependencyStatus = await FirebaseApp.CheckAndFixDependenciesAsync();
                if (dependencyStatus != DependencyStatus.Available)
                {
                    LastErrorMessage =
                        $"Firebase dependencies tidak tersedia ({dependencyStatus}). Pastikan Google Play Services dan Firebase SDK sudah terpasang (lihat FirebaseSetup.md).";
                    Debug.LogError($"[FirebaseManager] {LastErrorMessage}");
                    OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                    return false;
                }

                App = FirebaseApp.DefaultInstance;
                if (App == null || string.IsNullOrEmpty(App.Options?.ProjectId) || App.Options.ProjectId.Contains("YOUR_PROJECT"))
                {
                    LastErrorMessage =
                        "Konfigurasi Firebase belum lengkap. Tambahkan Assets/google-services.json dari Firebase Console (lihat FirebaseSetup.md).";
                    Debug.LogError($"[FirebaseManager] {LastErrorMessage}");
                    OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                    return false;
                }

                Auth = FirebaseAuth.DefaultInstance;
                Firestore = FirebaseFirestore.DefaultInstance;
                Storage = FirebaseStorage.DefaultInstance;

                IsInitialized = true;
                OnFirebaseInitialized?.Invoke();
                return true;
            }
            catch (Exception ex)
            {
                LastErrorMessage = $"Gagal menginisialisasi Firebase: {ex.Message}";
                Debug.LogException(ex);
                OnFirebaseConfigurationError?.Invoke(LastErrorMessage);
                return false;
            }
            finally
            {
                IsInitializing = false;
            }
        }
    }
}
