using Laplace.Game.MonsterSystem.Core;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    public sealed class FinalBossController : BossController
    {
        [SerializeField] private GameObject victoryPortalPrefab;

        public override void NotifyBossDefeated()
        {
            base.NotifyBossDefeated();
            if (bossWarningUI != null)
            {
                bossWarningUI.ShowWarning("VICTORY — Abyssal Sovereign Vanquished!");
            }
            if (victoryPortalPrefab != null)
            {
                Instantiate(victoryPortalPrefab, transform.position, Quaternion.identity);
            }
        }
    }
}
