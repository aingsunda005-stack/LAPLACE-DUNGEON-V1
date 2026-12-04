using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class WarriorController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private HealthSystem _health;

        public bool IsBerserkerActive { get; private set; }

        public void Configure(Core.CharacterController owner, CharacterStats stats, HealthSystem health)
        {
            _owner = owner;
            _stats = stats;
            _health = health;
        }

        public void ActivateBerserkerAwakening(float durationSeconds = 8f)
        {
            if (_stats == null || (_health != null && _health.IsDead)) return;
            IsBerserkerActive = true;
            _stats.AddOrReplaceModifier(new StatModifier("berserker_atk", StatAttribute.PhysicalAttack, 0f, 0.30f, durationSeconds));
            _stats.AddOrReplaceModifier(new StatModifier("berserker_def", StatAttribute.Defense, 0f, 0.20f, durationSeconds));
        }
    }
}
