using System;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Progression
{
    [DisallowMultipleComponent]
    public sealed class CharacterLevelSystem : MonoBehaviour
    {
        [Header("Configurable Level Bounds")]
        [SerializeField, Min(1)] private int maxLevel = 60;

        public event Action<int> OnLevelUp;
        public event Action<int, int, int> OnLevelStateSynced; // level, currentExp, requiredExp

        public int CurrentLevel { get; private set; } = 1;
        public int MaxLevel => maxLevel;

        private CharacterStats _stats;
        private CharacterEXPSystem _expSystem;

        public void Initialize(CharacterStats stats, CharacterEXPSystem expSystem, int initialLevel = 1, int initialExp = 0, int initialTotalExp = 0)
        {
            _stats = stats;
            _expSystem = expSystem;

            CurrentLevel = Mathf.Clamp(initialLevel, 1, maxLevel);
            if (_expSystem != null)
            {
                _expSystem.Configure(CurrentLevel, maxLevel, initialExp, initialTotalExp);
            }

            if (_stats != null)
            {
                _stats.SetLevel(CurrentLevel);
            }

            NotifySynced();
        }

        /// <summary>
        /// Applies authoritative progression returned from the Firebase Cloud Function grantCharacterExp.
        /// Never mutates Firestore EXP directly from the Unity client.
        /// </summary>
        public void ApplyBackendSyncedProgression(int serverLevel, int serverExp, int serverTotalExp)
        {
            int previousLevel = CurrentLevel;
            int clampedLevel = Mathf.Clamp(serverLevel, 1, maxLevel);

            CurrentLevel = clampedLevel;
            if (_expSystem != null)
            {
                _expSystem.Configure(clampedLevel, maxLevel, serverExp, serverTotalExp);
            }

            if (_stats != null && clampedLevel != previousLevel)
            {
                _stats.SetLevel(clampedLevel);
            }

            if (clampedLevel > previousLevel)
            {
                OnLevelUp?.Invoke(clampedLevel);
            }

            NotifySynced();
        }

        private void NotifySynced()
        {
            int curExp = _expSystem != null ? _expSystem.CurrentEXP : 0;
            int reqExp = _expSystem != null ? _expSystem.RequiredEXP : CharacterEXPSystem.CalculateRequiredExp(CurrentLevel);
            OnLevelStateSynced?.Invoke(CurrentLevel, curExp, reqExp);
        }
    }
}
