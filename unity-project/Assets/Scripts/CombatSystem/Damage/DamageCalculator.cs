using System.Collections.Generic;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Damage
{
    public enum DamageType
    {
        Physical,
        Magic,
        Critical,
        True
    }

    public struct DamageRequest
    {
        public string HitEventId;
        public GameObject Attacker;
        public float BaseDamage;
        public float PhysicalAttack;
        public float MagicAttack;
        public float DamageMultiplier;
        public bool UsesMagic;
        public bool IsTrueDamage;
        public float CriticalRate;
        public float CriticalDamage;
        public bool IsGuardBreak;
        public float KnockbackForce;
        public Vector3 HitDirection;
        public CombatHitEffectType EffectType;
    }

    public struct DamageResult
    {
        public bool Applied;
        public DamageType DamageType;
        public int FinalDamage;
        public bool IsCritical;
        public bool WasBlocked;
        public bool GuardBroken;
        public string ServerValidationPayload;
    }

    /// <summary>
    /// Single source of truth for client combat damage calculation and future multiplayer server validation packets.
    /// </summary>
    public static class DamageCalculator
    {
        private static readonly HashSet<string> ProcessedHitEvents = new HashSet<string>();

        public static void ClearHitCache() => ProcessedHitEvents.Clear();

        public static DamageResult CalculateDamage(DamageRequest request, float targetDefense, bool isTargetBlocking, float blockReduction, bool isTargetInvulnerable)
        {
            if (isTargetInvulnerable)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            if (!string.IsNullOrEmpty(request.HitEventId))
            {
                if (ProcessedHitEvents.Contains(request.HitEventId))
                {
                    return new DamageResult { Applied = false, FinalDamage = 0 };
                }

                if (ProcessedHitEvents.Count > 512) ProcessedHitEvents.Clear();
                ProcessedHitEvents.Add(request.HitEventId);
            }

            float statPower = request.UsesMagic ? Mathf.Max(0f, request.MagicAttack) : Mathf.Max(0f, request.PhysicalAttack);
            float preCrit = (Mathf.Max(0f, request.BaseDamage) + statPower * 0.85f) * Mathf.Max(0f, request.DamageMultiplier);

            bool isCrit = !request.IsTrueDamage && CriticalHitSystem.RollCritical(request.CriticalRate);
            float rawAfterCrit = preCrit * (isCrit ? CriticalHitSystem.GetCriticalMultiplier(request.CriticalDamage) : 1f);

            float mitigation = request.IsTrueDamage ? 0f : Mathf.Max(0f, targetDefense) / (Mathf.Max(0f, targetDefense) + 180f);
            float afterDefense = rawAfterCrit * (1f - mitigation);

            bool guardBroken = isTargetBlocking && request.IsGuardBreak;
            bool wasBlocked = isTargetBlocking && !guardBroken;
            if (wasBlocked)
            {
                afterDefense *= 1f - Mathf.Clamp(blockReduction, 0f, 0.9f);
            }

            int finalDamage = preCrit <= 0f ? 0 : Mathf.Max(1, Mathf.RoundToInt(afterDefense));
            DamageType type = request.IsTrueDamage
                ? DamageType.True
                : isCrit
                    ? DamageType.Critical
                    : request.UsesMagic
                        ? DamageType.Magic
                        : DamageType.Physical;

            return new DamageResult
            {
                Applied = true,
                DamageType = type,
                FinalDamage = finalDamage,
                IsCritical = isCrit,
                WasBlocked = wasBlocked,
                GuardBroken = guardBroken,
                ServerValidationPayload = $"{request.HitEventId}|{type}|{finalDamage}|{(isCrit ? 1 : 0)}"
            };
        }

        public static DamageResult ApplyDamageToReceiver(DamageRequest request, DamageReceiver receiver)
        {
            if (receiver == null || !receiver.IsValidTarget)
            {
                return new DamageResult { Applied = false, FinalDamage = 0 };
            }

            return receiver.ReceiveDamage(request);
        }
    }
}
