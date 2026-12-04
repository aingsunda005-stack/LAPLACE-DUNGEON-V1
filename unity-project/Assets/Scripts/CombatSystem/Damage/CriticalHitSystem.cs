using UnityEngine;

namespace Laplace.Game.CombatSystem.Damage
{
    public static class CriticalHitSystem
    {
        public const float MaxCriticalRatePercent = 85f;

        public static bool RollCritical(float criticalRatePercent, float? deterministicRoll01 = null)
        {
            float clampedRate = Mathf.Clamp(criticalRatePercent, 0f, MaxCriticalRatePercent);
            float roll = deterministicRoll01.HasValue
                ? Mathf.Clamp(deterministicRoll01.Value, 0f, 0.999999f)
                : Random.value;

            return roll * 100f < clampedRate;
        }

        public static float GetCriticalMultiplier(float criticalDamagePercent)
        {
            return Mathf.Max(1f, criticalDamagePercent / 100f);
        }
    }
}
