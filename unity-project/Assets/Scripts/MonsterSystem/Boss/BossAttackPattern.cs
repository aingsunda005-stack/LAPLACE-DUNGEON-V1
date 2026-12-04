using System;
using System.Collections;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    [DisallowMultipleComponent]
    public sealed class BossAttackPattern : MonoBehaviour
    {
        [SerializeField] private GameObject telegraphCirclePrefab;
        [SerializeField] private MonsterAnimationController animationController;

        private readonly Collider[] _hitBuffer = new Collider[8];
        private bool _isExecutingPattern;

        public bool IsExecuting => _isExecutingPattern;

        public void ExecutePattern(MonsterAttackPatternConfig config, Transform target, float attackPower, float phaseDamageMultiplier)
        {
            if (_isExecutingPattern || target == null) return;
            StartCoroutine(RunTelegraphedPattern(config, target, attackPower, phaseDamageMultiplier));
        }

        private IEnumerator RunTelegraphedPattern(MonsterAttackPatternConfig config, Transform target, float attackPower, float phaseMultiplier)
        {
            _isExecutingPattern = true;
            Vector3 strikePos = config.attackKind == MonsterAttackKind.RangedBolt ? target.position : transform.position;
            GameObject indicator = null;

            if (telegraphCirclePrefab != null)
            {
                indicator = Instantiate(telegraphCirclePrefab, strikePos + Vector3.up * 0.05f, Quaternion.identity);
                indicator.transform.localScale = Vector3.one * config.rangeMeters;
            }

            animationController?.TriggerAttack(config.animatorTrigger);
            yield return new WaitForSeconds(Mathf.Max(0.25f, config.telegraphDurationSeconds));

            if (indicator != null) Destroy(indicator);

            int count = Physics.OverlapSphereNonAlloc(strikePos, config.rangeMeters, _hitBuffer);
            string baseEventId = $"boss_pat_{config.patternId}_{Time.frameCount}_{Guid.NewGuid():N}";

            for (int i = 0; i < count; i++)
            {
                Collider col = _hitBuffer[i];
                if (col == null || col.gameObject == gameObject || !col.CompareTag("Player")) continue;
                if (!col.TryGetComponent(out DamageReceiver receiver)) continue;

                DamageRequest req = new DamageRequest
                {
                    HitEventId = $"{baseEventId}_{receiver.GetInstanceID()}",
                    Attacker = gameObject,
                    BaseDamage = 55f,
                    PhysicalAttack = attackPower,
                    MagicAttack = attackPower,
                    DamageMultiplier = config.damageMultiplier * phaseMultiplier,
                    UsesMagic = config.usesMagicDamage,
                    CriticalRate = 10f,
                    CriticalDamage = 150f,
                    IsGuardBreak = config.causesGuardBreak,
                    KnockbackForce = config.knockbackForce,
                    HitDirection = (col.transform.position - transform.position).normalized,
                    EffectType = CombatHitEffectType.HeavyImpact
                };

                DamageCalculator.ApplyDamageToReceiver(req, receiver);
            }

            _isExecutingPattern = false;
        }
    }
}
