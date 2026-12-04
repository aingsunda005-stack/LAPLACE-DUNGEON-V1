using Laplace.Game.MonsterSystem.Core;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Boss
{
    public sealed class MiniBossController : BossController
    {
        [SerializeField] private GameObject bonusTreasureChestPrefab;

        public override void NotifyBossDefeated()
        {
            base.NotifyBossDefeated();
            if (bonusTreasureChestPrefab != null)
            {
                Instantiate(bonusTreasureChestPrefab, transform.position + transform.forward * 1.5f, Quaternion.identity);
            }
        }
    }
}
