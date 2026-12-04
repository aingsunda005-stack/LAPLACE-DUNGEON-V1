using System;
using Laplace.Game.Profile;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.Level
{
    /// <summary>
    /// Holds authoritative server-synced Account Level and EXP state.
    /// Level progression mutations are executed exclusively on the backend.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountLevelManager : PersistentSingleton<AccountLevelManager>
    {
        [SerializeField]
        private AccountEXPManager expManager;

        public event Action<int, int, int, float> OnLevelDataChanged;

        public int CurrentLevel { get; private set; } = 1;
        public int CurrentExp => expManager != null ? expManager.CurrentExp : 0;
        public int TotalExp => expManager != null ? expManager.TotalExp : 0;
        public int NextLevelExp => AccountEXPManager.GetRequiredExpForNextLevel(CurrentLevel);
        public float ProgressRatio => expManager != null ? expManager.GetNormalizedProgress(CurrentLevel) : 0f;

        protected override void Awake()
        {
            base.Awake();
            if (expManager == null)
            {
                expManager = GetComponent<AccountEXPManager>() ?? gameObject.AddComponent<AccountEXPManager>();
            }
        }

        public void SyncFromProfile(PlayerData profile)
        {
            if (profile == null)
            {
                return;
            }

            CurrentLevel = Mathf.Max(1, profile.AccountLevel);
            if (expManager == null)
            {
                expManager = GetComponent<AccountEXPManager>() ?? gameObject.AddComponent<AccountEXPManager>();
            }

            expManager.SetReadOnlyExp(profile.AccountExp, profile.TotalExp);
            OnLevelDataChanged?.Invoke(CurrentLevel, CurrentExp, NextLevelExp, ProgressRatio);
        }
    }
}
