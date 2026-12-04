using UnityEngine;

namespace Laplace.Game.Level
{
    /// <summary>
    /// Pure read-only EXP curve helper mirroring the backend Cloud Function progression formula.
    /// Client code cannot mutate EXP or Level in Firestore (enforced by firestore.rules).
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountEXPManager : MonoBehaviour
    {
        public const int BaseExpRequirement = 100;

        public int CurrentExp { get; private set; }
        public int TotalExp { get; private set; }

        public void SetReadOnlyExp(int currentLevelExp, int totalExp)
        {
            CurrentExp = Mathf.Max(0, currentLevelExp);
            TotalExp = Mathf.Max(0, totalExp);
        }

        public static int GetRequiredExpForNextLevel(int currentLevel)
        {
            int safeLevel = Mathf.Max(1, currentLevel);
            return BaseExpRequirement * safeLevel * safeLevel;
        }

        public float GetNormalizedProgress(int currentLevel)
        {
            int required = GetRequiredExpForNextLevel(currentLevel);
            if (required <= 0)
            {
                return 0f;
            }

            return Mathf.Clamp01((float)CurrentExp / required);
        }
    }
}
