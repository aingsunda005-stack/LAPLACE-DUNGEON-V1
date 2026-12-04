using System;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillHitDetection : MonoBehaviour
    {
        [SerializeField] private LayerMask enemyLayerMask = ~0;
        private readonly Collider[] _overlapBuffer = new Collider[24];

        public int ExecuteSkillHits(
            GameObject attacker,
            CharacterSkillData skillData,
            CharacterStats stats,
            Vector3 origin,
            Vector3 forward,
            DamageReceiver lockedTarget = null)
        {
            if (skillData == null) return 0;

            string baseEventId = $"skill_{skillData.skillId}_{Time.frameCount}_{Guid.NewGuid():N}";
            int totalHits = 0;

            if (!skillData.isAreaOfEffect && lockedTarget != null && lockedTarget.IsValidTarget)
            {
                float dist = Vector3.Distance(origin, lockedTarget.transform.position);
                if (dist <= skillData.rangeMeters + 1f)
                {
                    if (ApplyToReceiver(attacker, skillData, stats, lockedTarget, $"{baseEventId}_{lockedTarget.GetInstanceID()}", forward))
                    {
                        return 1;
                    }
                }
            }

            float radius = skillData.isAreaOfEffect ? Mathf.Max(2.5f, skillData.rangeMeters * 0.65f) : skillData.rangeMeters;
            Vector3 center = skillData.isAreaOfEffect ? origin + forward * (skillData.rangeMeters * 0.4f) : origin;
            int count = Physics.OverlapSphereNonAlloc(center, radius, _overlapBuffer, enemyLayerMask, QueryTriggerInteraction.Ignore);

            for (int i = 0; i < count; i++)
            {
                Collider col = _overlapBuffer[i];
                if (col == null || col.gameObject == attacker) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                if (ApplyToReceiver(attacker, skillData, stats, receiver, $"{baseEventId}_{receiver.GetInstanceID()}", forward))
                {
                    totalHits++;
                    if (!skillData.isAreaOfEffect) break;
                }
            }

            return totalHits;
        }

        private bool ApplyToReceiver(
            GameObject attacker,
            CharacterSkillData skillData,
            CharacterStats stats,
            DamageReceiver receiver,
            string hitEventId,
            Vector3 forward)
        {
            Vector3 dir = (receiver.transform.position - attacker.transform.position);
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f) dir.Normalize(); else dir = forward;

            DamageRequest req = new DamageRequest
            {
                HitEventId = hitEventId,
                Attacker = attacker,
                BaseDamage = skillData.baseDamage,
                PhysicalAttack = stats != null ? stats.PhysicalAttack : 100f,
                MagicAttack = stats != null ? stats.MagicAttack : 100f,
                DamageMultiplier = skillData.scalingMultiplier,
                UsesMagic = skillData.usesMagicScaling,
                CriticalRate = stats != null ? stats.CriticalRate : 15f,
                CriticalDamage = stats != null ? stats.CriticalDamage : 150f,
                KnockbackForce = 2.4f,
                HitDirection = dir,
                EffectType = skillData.usesMagicScaling ? CombatHitEffectType.MagicImpact : CombatHitEffectType.SwordSlash
            };

            DamageResult result = DamageCalculator.ApplyDamageToReceiver(req, receiver);
            if (result.Applied)
            {
                CombatManager.Instance?.HitEffects?.SpawnHitEffect(
                    result.IsCritical ? CombatHitEffectType.CriticalHit : req.EffectType,
                    receiver.transform.position + Vector3.up * 1.15f,
                    result.FinalDamage,
                    result.IsCritical);
                return true;
            }
            return false;
        }
    }
}
