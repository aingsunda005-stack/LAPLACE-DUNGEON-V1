using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Progression
{
    [DisallowMultipleComponent]
    public sealed class CharacterEXPSystem : MonoBehaviour
    {
        public event Action<int, int, float> OnExpUpdated; // currentExp, requiredExp, normalizedRatio

        public int CurrentEXP { get; private set; }
        public int TotalEXP { get; private set; }
        public int RequiredEXP { get; private set; } = 120;
        public float LevelProgress => RequiredEXP > 0 ? Mathf.Clamp01((float)CurrentEXP / RequiredEXP) : 1f;

        private int _currentLevel = 1;
        private int _maxLevel = 60;

        public static int CalculateRequiredExp(int level)
        {
            int safeLevel = Mathf.Max(1, level);
            return 120 * safeLevel * safeLevel;
        }

        public void Configure(int level, int maxLevel, int exp, int totalExp)
        {
            _currentLevel = Mathf.Clamp(level, 1, maxLevel);
            _maxLevel = Mathf.Max(1, maxLevel);
            RequiredEXP = _currentLevel >= _maxLevel ? 0 : CalculateRequiredExp(_currentLevel);
            CurrentEXP = _currentLevel >= _maxLevel ? 0 : Mathf.Max(0, exp);
            TotalEXP = Mathf.Max(0, totalExp);
            OnExpUpdated?.Invoke(CurrentEXP, RequiredEXP, LevelProgress);
        }

        /// <summary>
        /// Preview helper calculating expected level/EXP state matching the backend Cloud Function curve.
        /// Authoritative writes must always invoke Firebase Functions grantCharacterExp.
        /// </summary>
        public (int nextLevel, int nextExp, int nextTotalExp) PreviewBackendExpCurve(int deltaExp)
        {
            int safeDelta = Mathf.Max(0, deltaExp);
            int level = _currentLevel;
            int exp = CurrentEXP + safeDelta;
            int total = TotalEXP + safeDelta;

            while (level < _maxLevel && exp >= CalculateRequiredExp(level))
            {
                exp -= CalculateRequiredExp(level);
                level += 1;
            }

            if (level >= _maxLevel)
            {
                exp = 0;
            }

            return (level, exp, total);
        }
    }
}
