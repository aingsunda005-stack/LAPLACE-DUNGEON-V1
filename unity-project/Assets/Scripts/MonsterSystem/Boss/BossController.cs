using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.MonsterSystem.UI;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    [DisallowMultipleComponent]
    public class BossController : MonoBehaviour
    {
        [SerializeField] protected BossPhaseManager phaseManager;
        [SerializeField] protected BossAttackPattern attackPattern;
        [SerializeField] protected BossHealthUI bossHealthUI;
        [SerializeField] protected BossWarningUI bossWarningUI;

        protected MonsterController Monster;
        private float _introTimer;
        private int _patternCursor;

        public virtual void BeginBossEncounter(MonsterController controller)
        {
            Monster = controller;
            BossPhaseData phaseData = controller.Data.bossPhaseData;
            phaseManager?.Initialize(phaseData);

            _introTimer = phaseData != null ? phaseData.introDurationSeconds : 1.1f;
            controller.StateMachine?.SetBossState(BossAIState.BossIntro);

            if (bossHealthUI != null) bossHealthUI.ShowBossBar(controller);
            if (bossWarningUI != null) bossWarningUI.ShowWarning($"WARNING: {controller.Data.monsterName} (Lv.{controller.Data.monsterLevel})");

            if (controller.Health != null)
            {
                controller.Health.OnHealthChanged += HandleBossHpChanged;
            }
        }

        public virtual void TickBoss(float dt)
        {
            phaseManager?.TickPhaseTimers(dt);

            if (_introTimer > 0f)
            {
                _introTimer -= dt;
                if (_introTimer <= 0f && Monster != null)
                {
                    Monster.StateMachine?.SetBossState(BossAIState.BossPhase1);
                }
            }
        }

        public virtual void ExecuteBossPattern(Transform target)
        {
            if (Monster == null || attackPattern == null || attackPattern.IsExecuting) return;
            var patterns = Monster.Data.attackData != null ? Monster.Data.attackData.attackPatterns : null;
            if (patterns == null || patterns.Length == 0) return;

            MonsterAttackPatternConfig chosen = patterns[_patternCursor % patterns.Length];
            _patternCursor++;

            float atk = Monster.Data.statsData != null ? Monster.Data.statsData.attackPower : Monster.Data.attack;
            float mul = phaseManager != null ? phaseManager.ActiveDamageMultiplier : 1f;
            attackPattern.ExecutePattern(chosen, target, atk, mul);
        }

        public virtual void NotifyBossDefeated()
        {
            if (Monster != null && Monster.Health != null)
            {
                Monster.Health.OnHealthChanged -= HandleBossHpChanged;
            }
            bossHealthUI?.HideBossBar();
        }

        private void HandleBossHpChanged(float cur, float max)
        {
            if (Monster != null) phaseManager?.EvaluateHp(Monster.Health);
            bossHealthUI?.UpdateBossHp(cur, max, phaseManager != null ? phaseManager.CurrentPhase : 1, phaseManager != null && phaseManager.IsEnraged);
        }
    }
}
