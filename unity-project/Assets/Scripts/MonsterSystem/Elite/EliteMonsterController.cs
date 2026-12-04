using Laplace.Game.MonsterSystem.AI;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Elite
{
    [DisallowMultipleComponent]
    public sealed class EliteMonsterController : MonoBehaviour
    {
        [SerializeField] private GameObject eliteAuraVfx;
        [SerializeField] private MonsterDefenseAI defenseAI;
        [SerializeField] private float guardIntervalSeconds = 7f;

        private float _guardTimer;

        public void ActivateEliteAura()
        {
            if (eliteAuraVfx != null) eliteAuraVfx.SetActive(true);
            _guardTimer = guardIntervalSeconds;
        }

        private void Update()
        {
            if (defenseAI == null) return;
            _guardTimer -= Time.deltaTime;
            if (_guardTimer <= 0f)
            {
                _guardTimer = guardIntervalSeconds;
                defenseAI.TryRaiseGuard(1.6f);
            }
        }
    }
}
