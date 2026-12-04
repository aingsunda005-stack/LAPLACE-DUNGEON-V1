using System;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.MonsterSystem.Animation;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.AI
{
    [DisallowMultipleComponent]
    public sealed class MonsterAttackAI : MonoBehaviour
    {
        [SerializeField] private MonsterStateMachine stateMachine;
        [SerializeField] private MonsterAnimationController animationController;
        [SerializeField] private AudioSource sfxSource;

        private MonsterAttackData _attackData;
        private MonsterStats _stats;
        private float _cooldownRemaining;
        private MonsterAttackPatternConfig _pendingPattern;
        private Transform _pendingTarget;
        private string _activeAttackEventId;

        public void Configure(MonsterAttackData attackData, MonsterStats stats)
        {
            _attackData = attackData;
            _stats = stats;
            _cooldownRemaining = 0.5f;
        }

        public void TickCooldown(float dt)
        {
            if (_cooldownRemaining > 0f) _cooldownRemaining = Mathf.Max(0f, _cooldownRemaining - dt);
        }

        public float GetEffectiveRange()
        {
            if (_attackData != null && _attackData.attackPatterns != null && _attackData.attackPatterns.Length > 0)
            {
                return _attackData.attackPatterns[0].rangeMeters;
            }
            return 2.4f;
        }

        public bool TryAttackTarget(Transform target)
        {
            if (target == null || _cooldownRemaining > 0f) return false;
            if (stateMachine != null && !stateMachine.TrySetState(MonsterAIState.Attacking, 0.7f)) return false;

            MonsterAttackPatternConfig pattern = SelectPattern();
            _pendingPattern = pattern;
            _pendingTarget = target;
            _activeAttackEventId = $"mon_atk_{GetInstanceID()}_{Time.frameCount}_{Guid.NewGuid():N}";
            _cooldownRemaining = Mathf.Max(0.35f, pattern.cooldownSeconds);

            animationController?.TriggerAttack(pattern.animatorTrigger);
            if (sfxSource != null && pattern.attackSfx != null)
            {
                sfxSource.PlayOneShot(pattern.attackSfx);
            }
            return true;
        }

        /// <summary>
        /// Invoked by Unity Animation Event at the exact impact frame to avoid multi-hit glitches.
        /// </summary>
        public void AnimEvent_ExecuteAttackHit()
        {
            if (stateMachine != null && stateMachine.IsDead) return;
            if (_pendingTarget == null) return;
            if (!_pendingTarget.TryGetComponent(out DamageReceiver receiver)) return;

            float dist = Vector3.Distance(transform.position, _pendingTarget.position);
            if (dist > _pendingPattern.rangeMeters + 0.75f) return;

            Vector3 dir = (_pendingTarget.position - transform.position);
            dir.y = 0f;
            if (dir.sqrMagnitude > 0.001f) dir.Normalize();

            DamageRequest request = new DamageRequest
            {
                HitEventId = _activeAttackEventId,
                Attacker = gameObject,
                BaseDamage = 40f,
                PhysicalAttack = _stats != null ? _stats.AttackPower : 68f,
                MagicAttack = _stats != null ? _stats.AttackPower : 68f,
                DamageMultiplier = Mathf.Max(0.5f, _pendingPattern.damageMultiplier),
                UsesMagic = _pendingPattern.usesMagicDamage,
                CriticalRate = 8f,
                CriticalDamage = 145f,
                IsGuardBreak = _pendingPattern.causesGuardBreak,
                KnockbackForce = _pendingPattern.knockbackForce,
                HitDirection = dir,
                EffectType = _pendingPattern.usesMagicDamage ? CombatHitEffectType.MagicImpact : CombatHitEffectType.SwordSlash
            };

            DamageCalculator.ApplyDamageToReceiver(request, receiver);
        }

        private MonsterAttackPatternConfig SelectPattern()
        {
            if (_attackData != null && _attackData.attackPatterns != null && _attackData.attackPatterns.Length > 0)
            {
                int idx = UnityEngine.Random.Range(0, _attackData.attackPatterns.Length);
                return _attackData.attackPatterns[idx];
            }

            return new MonsterAttackPatternConfig
            {
                patternId = "default_melee",
                attackKind = MonsterAttackKind.BasicMelee,
                animatorTrigger = "Attack",
                rangeMeters = 2.4f,
                damageMultiplier = 1f,
                cooldownSeconds = 1.85f
            };
        }
    }
}
