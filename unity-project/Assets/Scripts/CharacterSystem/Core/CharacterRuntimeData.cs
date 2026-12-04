using System;
using Laplace.Game.CharacterSystem.Data;

namespace Laplace.Game.CharacterSystem.Core
{
    [Serializable]
    public sealed class CharacterRuntimeData
    {
        public string characterId = "warrior";
        public CharacterClass characterClass = CharacterClass.Warrior;
        public int currentLevel = 1;
        public int currentExp = 0;
        public int totalExp = 0;
        public float currentHP;
        public float currentMana;
        public float currentStamina;
        public float ultimateEnergy;
    }
}
