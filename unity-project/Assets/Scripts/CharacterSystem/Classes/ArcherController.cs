using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class ArcherController : MonoBehaviour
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

        public void TriggerHawkeyeFocus(float durationSeconds = 6f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("archer_crit_focus", StatAttribute.CriticalRate, 18f, 0f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("archer_spd_focus", StatAttribute.AttackSpeed, 0f, 0.22f, durationSeconds));
        }
    }
}
