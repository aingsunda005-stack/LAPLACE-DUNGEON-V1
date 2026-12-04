using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class RogueController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private StaminaSystem _stamina;

        public void Configure(Core.CharacterController owner, CharacterStats stats, StaminaSystem stamina)
        {
            _owner = owner;
            _stats = stats;
            _stamina = stamina;
        }

        public void TriggerShadowMomentum(float durationSeconds = 5f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("rogue_crit_dmg", StatAttribute.CriticalDamage, 45f, 0f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("rogue_move_spd", StatAttribute.MovementSpeed, 0f, 0.24f, durationSeconds));
        }
    }
}
