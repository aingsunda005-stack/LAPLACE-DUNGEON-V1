using System.Collections.Generic;
using UnityEngine;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Traps
{
    /// <summary>
    /// Resolves trap damage against Stage 4 HealthSystem and CharacterStats,
    /// enforcing per-target hit cooldown so continuous gas or fire zones tick fairly.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TrapDamage : MonoBehaviour
    {
        [SerializeField] private float rawDamage = 135f;
        [SerializeField] private float hitCooldownSeconds = 1.0f;

        private readonly Dictionary<int, float> _lastHitTimeByTarget = new Dictionary<int, float>();

        public void ApplyTrapHit(GameObject victim, DungeonTrapType trapType)
        {
            if (victim == null) return;
            int id = victim.GetInstanceID();
            float now = Time.time;

            if (_lastHitTimeByTarget.TryGetValue(id, out float lastHit) && now - lastHit < hitCooldownSeconds)
            {
                return;
            }

            var health = victim.GetComponent<HealthSystem>() ?? victim.GetComponentInParent<HealthSystem>();
            if (health == null || health.IsDead) return;

            var stats = victim.GetComponent<CharacterStats>() ?? victim.GetComponentInParent<CharacterStats>();
            float defense = stats != null ? stats.Defense : 0f;

            _lastHitTimeByTarget[id] = now;
            float applied = health.ApplyDamage(rawDamage, defense);

            var anim = victim.GetComponent<CharacterAnimationController>() ?? victim.GetComponentInParent<CharacterAnimationController>();
            if (health.IsDead)
            {
                anim?.TriggerDeath();
                WorldManager.Instance?.RespawnPlayerAtCheckpoint();
            }
            else
            {
                anim?.TriggerHitReaction();
                WorldManager.Instance?.RaiseWorldBanner($"{trapType} hit for {Mathf.RoundToInt(applied)} DMG");
            }
        }
    }
}
