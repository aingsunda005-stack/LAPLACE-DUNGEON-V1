using Laplace.Game.CharacterSystem.Classes;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Skills;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Ultimate
{
    [DisallowMultipleComponent]
    public sealed class UltimateController : MonoBehaviour
    {
        [SerializeField] private SkillExecutor skillExecutor;

        private void Awake()
        {
            skillExecutor ??= GetComponent<SkillExecutor>();
        }

        public void ExecuteUltimateEffect(CharacterUltimateData data, CharacterStats stats)
        {
            if (data == null) return;

            if (data.ultimateVfxPrefab != null && skillExecutor != null)
            {
                skillExecutor.SpawnPooledVfx(data.ultimateVfxPrefab, transform.position, transform.rotation, 3.2f);
            }

            // Trigger optional class-specific awakening buff
            GetComponent<WarriorController>()?.ActivateBerserkerAwakening(data.auraDurationSeconds);
            GetComponent<MageController>()?.ApplyArcaneSurge(data.auraDurationSeconds);
            GetComponent<ArcherController>()?.TriggerHawkeyeFocus(data.auraDurationSeconds);
            GetComponent<RogueController>()?.TriggerShadowMomentum(data.auraDurationSeconds);
        }
    }
}
