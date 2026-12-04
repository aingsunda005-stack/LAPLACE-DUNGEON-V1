using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Classes
{
    [DisallowMultipleComponent]
    public sealed class MageController : MonoBehaviour
    {
        private Core.CharacterController _owner;
        private CharacterStats _stats;
        private ManaSystem _mana;

        public void Configure(Core.CharacterController owner, CharacterStats stats, ManaSystem mana)
        {
            _owner = owner;
            _stats = stats;
            _mana = mana;
        }

        public void ApplyArcaneSurge(float durationSeconds = 6f)
        {
            if (_stats == null) return;
            _stats.AddOrReplaceModifier(new StatModifier("mage_arcane_surge", StatAttribute.MagicAttack, 0f, 0.25f, durationSeconds));
            _mana?.RestoreMana(_mana.MaxMana * 0.15f);
        }
    }
}
